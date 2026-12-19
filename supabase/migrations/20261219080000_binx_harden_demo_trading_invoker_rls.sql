-- Keep demo order execution invoker-scoped. RLS and row grants constrain all writes to the signed-in owner.
drop policy if exists demo_accounts_insert_own on public.demo_trading_accounts;
create policy demo_accounts_insert_own on public.demo_trading_accounts for insert to authenticated with check ((select auth.uid())=owner_id);
drop policy if exists demo_accounts_update_own on public.demo_trading_accounts;
create policy demo_accounts_update_own on public.demo_trading_accounts for update to authenticated using ((select auth.uid())=owner_id) with check ((select auth.uid())=owner_id);
drop policy if exists demo_trades_insert_own on public.demo_trading_trades;
create policy demo_trades_insert_own on public.demo_trading_trades for insert to authenticated with check ((select auth.uid())=owner_id);
grant insert,update on public.demo_trading_accounts to authenticated;
grant insert on public.demo_trading_trades to authenticated;
create or replace function public.execute_demo_market_order(p_symbol text,p_side text,p_quantity numeric,p_reference_price numeric)
returns jsonb language plpgsql security invoker set search_path = ''
as $$
declare
 v_owner uuid:=auth.uid(); v_account public.demo_trading_accounts%rowtype; v_quote numeric(30,8); v_trade public.demo_trading_trades%rowtype; v_asset numeric(30,8);
begin
 if v_owner is null then raise exception 'Authentication required.'; end if;
 if p_symbol not in ('BTCUSDT','ETHUSDT') then raise exception 'Unsupported demo market.'; end if;
 if p_side not in ('buy','sell') then raise exception 'Invalid order side.'; end if;
 if p_quantity is null or p_quantity<=0 or p_quantity>100 then raise exception 'Quantity is outside demo limits.'; end if;
 if p_reference_price is null or p_reference_price<=0 or p_reference_price>10000000 then raise exception 'Invalid reference price.'; end if;
 v_quote:=round(p_quantity*p_reference_price,8);
 insert into public.demo_trading_accounts(owner_id) values(v_owner) on conflict(owner_id) do nothing;
 select * into v_account from public.demo_trading_accounts where owner_id=v_owner for update;
 if p_side='buy' then
  if v_account.usdt<v_quote then raise exception 'Insufficient demo USDT balance.'; end if;
  update public.demo_trading_accounts set usdt=usdt-v_quote,btc=btc+case when p_symbol='BTCUSDT' then p_quantity else 0 end,
   eth=eth+case when p_symbol='ETHUSDT' then p_quantity else 0 end,updated_at=now() where owner_id=v_owner returning * into v_account;
 else
  v_asset:=case when p_symbol='BTCUSDT' then v_account.btc else v_account.eth end;
  if v_asset<p_quantity then raise exception 'Insufficient demo asset balance.'; end if;
  update public.demo_trading_accounts set usdt=usdt+v_quote,btc=btc-case when p_symbol='BTCUSDT' then p_quantity else 0 end,
   eth=eth-case when p_symbol='ETHUSDT' then p_quantity else 0 end,updated_at=now() where owner_id=v_owner returning * into v_account;
 end if;
 insert into public.demo_trading_trades(owner_id,symbol,side,quantity,reference_price,quote_amount)
  values(v_owner,p_symbol,p_side,p_quantity,p_reference_price,v_quote) returning * into v_trade;
 return jsonb_build_object('trade',jsonb_build_object('id',v_trade.id,'symbol',v_trade.symbol,'side',v_trade.side,'quantity',v_trade.quantity,
  'referencePrice',v_trade.reference_price,'quoteAmount',v_trade.quote_amount,'label',v_trade.execution_label,'createdAt',v_trade.created_at),
  'balances',jsonb_build_object('usdt',v_account.usdt,'btc',v_account.btc,'eth',v_account.eth));
end;
$$;