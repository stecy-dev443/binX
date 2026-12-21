-- Use the same account-then-order lock sequence as fill processing.
-- This avoids opposite lock ordering during concurrent cancellation and fills.
create or replace function public.cancel_demo_pending_order(p_order_id uuid)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
 v_owner uuid:=auth.uid(); v_order public.demo_trading_orders%rowtype; v_account public.demo_trading_accounts%rowtype;
 v_balances jsonb; v_balance numeric(30,8);
begin
 if v_owner is null then raise exception 'Authentication required.'; end if;
 select * into v_account from public.demo_trading_accounts where owner_id=v_owner for update;
 if not found then raise exception 'Demo account not found.'; end if;
 select * into v_order from public.demo_trading_orders where id=p_order_id and owner_id=v_owner for update;
 if not found then raise exception 'Order not found.'; end if;
 if v_order.status<>'open' then raise exception 'Only open orders can be cancelled.'; end if;
 v_balances:=v_account.asset_balances;
 v_balance:=coalesce((v_balances->>v_order.reserved_asset)::numeric,0);
 v_balances:=jsonb_set(v_balances,array[v_order.reserved_asset],to_jsonb(round(v_balance+v_order.reserved_amount,8)),true);
 update public.demo_trading_accounts set asset_balances=v_balances,
  usdt=coalesce((v_balances->>'USDT')::numeric,0),btc=coalesce((v_balances->>'BTC')::numeric,0),
  eth=coalesce((v_balances->>'ETH')::numeric,0),updated_at=now() where owner_id=v_owner;
 update public.demo_trading_orders set status='cancelled',updated_at=now() where id=v_order.id;
 return jsonb_build_object('status','cancelled','order_id',v_order.id,'balances',v_balances);
end; $$;