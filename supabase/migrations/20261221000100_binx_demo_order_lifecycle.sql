-- Persistent demo limit/stop orders with balance reservation and cancellation.
-- This is isolated from customer wallets and all live execution paths.
create table if not exists public.demo_trading_orders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  symbol text not null check (symbol ~ '^[A-Z0-9]{2,12}USDT$'),
  side text not null check (side in ('buy','sell')),
  order_type text not null check (order_type in ('limit','stop')),
  quantity numeric(30,8) not null check (quantity > 0),
  trigger_price numeric(30,8) not null check (trigger_price > 0),
  reserved_asset text not null,
  reserved_amount numeric(30,8) not null check (reserved_amount > 0),
  status text not null default 'open' check (status in ('open','filled','cancelled')),
  filled_price numeric(30,8),
  filled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists demo_orders_owner_status_idx on public.demo_trading_orders(owner_id,status,created_at desc);
alter table public.demo_trading_orders enable row level security;
drop policy if exists demo_orders_read_own on public.demo_trading_orders;
create policy demo_orders_read_own on public.demo_trading_orders for select to authenticated using ((select auth.uid())=owner_id);
drop policy if exists demo_orders_insert_own on public.demo_trading_orders;
create policy demo_orders_insert_own on public.demo_trading_orders for insert to authenticated with check ((select auth.uid())=owner_id);
drop policy if exists demo_orders_update_own on public.demo_trading_orders;
create policy demo_orders_update_own on public.demo_trading_orders for update to authenticated using ((select auth.uid())=owner_id) with check ((select auth.uid())=owner_id);
revoke all on public.demo_trading_orders from anon,authenticated;
grant select,insert,update on public.demo_trading_orders to authenticated;

create or replace function public.submit_demo_pending_order(p_symbol text,p_side text,p_order_type text,p_quantity numeric,p_trigger_price numeric)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare v_owner uuid:=auth.uid(); v_account public.demo_trading_accounts%rowtype; v_base text; v_asset text; v_reserve numeric(30,8); v_balances jsonb; v_balance numeric(30,8); v_order public.demo_trading_orders%rowtype;
begin
 if v_owner is null then raise exception 'Authentication required.'; end if;
 if p_symbol is null or p_symbol !~ '^[A-Z0-9]{2,12}USDT$' then raise exception 'Unsupported demo market.'; end if;
 if p_side not in ('buy','sell') or p_order_type not in ('limit','stop') then raise exception 'Invalid order type or side.'; end if;
 if p_quantity is null or p_quantity<=0 or p_quantity>1000000 or p_trigger_price is null or p_trigger_price<=0 or p_trigger_price>10000000 then raise exception 'Invalid quantity or trigger price.'; end if;
 v_base:=left(p_symbol,length(p_symbol)-4); if v_base='USDT' then raise exception 'Invalid base asset.'; end if;
 v_asset:=case when p_side='buy' then 'USDT' else v_base end;
 v_reserve:=case when p_side='buy' then round(p_quantity*p_trigger_price,8) else round(p_quantity,8) end;
 insert into public.demo_trading_accounts(owner_id) values(v_owner) on conflict(owner_id) do nothing;
 select * into v_account from public.demo_trading_accounts where owner_id=v_owner for update;
 v_balances:=v_account.asset_balances; v_balance:=coalesce((v_balances->>v_asset)::numeric,0);
 if v_balance<v_reserve then raise exception 'Insufficient demo balance to reserve this order.'; end if;
 v_balances:=jsonb_set(v_balances,array[v_asset],to_jsonb(round(v_balance-v_reserve,8)),true);
 update public.demo_trading_accounts set asset_balances=v_balances,usdt=coalesce((v_balances->>'USDT')::numeric,0),btc=coalesce((v_balances->>'BTC')::numeric,0),eth=coalesce((v_balances->>'ETH')::numeric,0),updated_at=now() where owner_id=v_owner;
 insert into public.demo_trading_orders(owner_id,symbol,side,order_type,quantity,trigger_price,reserved_asset,reserved_amount)
 values(v_owner,p_symbol,p_side,p_order_type,round(p_quantity,8),round(p_trigger_price,8),v_asset,v_reserve) returning * into v_order;
 return jsonb_build_object('order',to_jsonb(v_order),'balances',v_balances);
end; $$;

create or replace function public.cancel_demo_pending_order(p_order_id uuid)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare v_owner uuid:=auth.uid(); v_order public.demo_trading_orders%rowtype; v_account public.demo_trading_accounts%rowtype; v_balances jsonb; v_balance numeric(30,8);
begin
 if v_owner is null then raise exception 'Authentication required.'; end if;
 -- Lock account first to keep lock order consistent with fill processing.
 select * into v_account from public.demo_trading_accounts where owner_id=v_owner for update;
 if not found then raise exception 'Demo account not found.'; end if;
 select * into v_order from public.demo_trading_orders where id=p_order_id and owner_id=v_owner for update;
 if not found then raise exception 'Order not found.'; end if;
 if v_order.status<>'open' then raise exception 'Only open orders can be cancelled.'; end if;
 v_balances:=v_account.asset_balances; v_balance:=coalesce((v_balances->>v_order.reserved_asset)::numeric,0);
 v_balances:=jsonb_set(v_balances,array[v_order.reserved_asset],to_jsonb(round(v_balance+v_order.reserved_amount,8)),true);
 update public.demo_trading_accounts set asset_balances=v_balances,usdt=coalesce((v_balances->>'USDT')::numeric,0),btc=coalesce((v_balances->>'BTC')::numeric,0),eth=coalesce((v_balances->>'ETH')::numeric,0),updated_at=now() where owner_id=v_owner;
 update public.demo_trading_orders set status='cancelled',updated_at=now() where id=v_order.id;
 return jsonb_build_object('status','cancelled','order_id',v_order.id,'balances',v_balances);
end; $$;

create or replace function public.process_demo_pending_orders(p_symbol text,p_market_price numeric)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare v_owner uuid:=auth.uid(); v_account public.demo_trading_accounts%rowtype; v_order public.demo_trading_orders%rowtype; v_base text; v_balances jsonb; v_quote numeric(30,8); v_refund numeric(30,8); v_current numeric(30,8); v_filled integer:=0;
begin
 if v_owner is null then raise exception 'Authentication required.'; end if;
 if p_symbol is null or p_symbol !~ '^[A-Z0-9]{2,12}USDT$' or p_market_price is null or p_market_price<=0 or p_market_price>10000000 then raise exception 'Invalid market reference.'; end if;
 v_base:=left(p_symbol,length(p_symbol)-4);
 select * into v_account from public.demo_trading_accounts where owner_id=v_owner for update;
 if not found then return jsonb_build_object('filled',0); end if;
 v_balances:=v_account.asset_balances;
 for v_order in select * from public.demo_trading_orders where owner_id=v_owner and symbol=p_symbol and status='open' order by created_at,id for update loop
  if not ((v_order.order_type='limit' and ((v_order.side='buy' and p_market_price<=v_order.trigger_price) or (v_order.side='sell' and p_market_price>=v_order.trigger_price)))
       or (v_order.order_type='stop' and ((v_order.side='buy' and p_market_price>=v_order.trigger_price) or (v_order.side='sell' and p_market_price<=v_order.trigger_price)))) then continue; end if;
  v_current:=round(p_market_price,8); v_quote:=round(v_order.quantity*v_current,8);
  if v_order.side='buy' then
   if v_quote>v_order.reserved_amount then continue; end if;
   v_refund:=v_order.reserved_amount-v_quote;
   v_balances:=jsonb_set(v_balances,'{USDT}',to_jsonb(round(coalesce((v_balances->>'USDT')::numeric,0)+v_refund,8)),true);
   v_balances:=jsonb_set(v_balances,array[v_base],to_jsonb(round(coalesce((v_balances->>v_base)::numeric,0)+v_order.quantity,8)),true);
  else
   v_balances:=jsonb_set(v_balances,'{USDT}',to_jsonb(round(coalesce((v_balances->>'USDT')::numeric,0)+v_quote,8)),true);
  end if;
  insert into public.demo_trading_trades(owner_id,symbol,side,quantity,reference_price,quote_amount) values(v_owner,p_symbol,v_order.side,v_order.quantity,v_current,v_quote);
  update public.demo_trading_orders set status='filled',filled_price=v_current,filled_at=now(),updated_at=now() where id=v_order.id;
  v_filled:=v_filled+1;
 end loop;
 update public.demo_trading_accounts set asset_balances=v_balances,usdt=coalesce((v_balances->>'USDT')::numeric,0),btc=coalesce((v_balances->>'BTC')::numeric,0),eth=coalesce((v_balances->>'ETH')::numeric,0),updated_at=now() where owner_id=v_owner;
 return jsonb_build_object('filled',v_filled,'balances',v_balances);
end; $$;

revoke all on function public.submit_demo_pending_order(text,text,text,numeric,numeric) from public,anon;
revoke all on function public.cancel_demo_pending_order(uuid) from public,anon;
revoke all on function public.process_demo_pending_orders(text,numeric) from public,anon;
grant execute on function public.submit_demo_pending_order(text,text,text,numeric,numeric) to authenticated;
grant execute on function public.cancel_demo_pending_order(uuid) to authenticated;
grant execute on function public.process_demo_pending_orders(text,numeric) to authenticated;