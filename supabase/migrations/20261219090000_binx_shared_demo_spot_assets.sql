-- Extend the same isolated demo ledger to every USDT spot market exposed by BinX.
-- This remains paper execution; it never touches customer wallets or live execution controls.
alter table public.demo_trading_accounts
  add column if not exists asset_balances jsonb not null
  default '{"USDT":10000,"BTC":0.1,"ETH":1}'::jsonb;

update public.demo_trading_accounts
set asset_balances = jsonb_build_object(
  'USDT', usdt, 'BTC', btc, 'ETH', eth
)
where asset_balances = '{"USDT":10000,"BTC":0.1,"ETH":1}'::jsonb
  and (usdt <> 10000 or btc <> 0.1 or eth <> 1);

alter table public.demo_trading_trades
  drop constraint if exists demo_trading_trades_symbol_check;
alter table public.demo_trading_trades
  add constraint demo_trading_trades_symbol_check
  check (symbol ~ '^[A-Z0-9]{2,12}USDT$');

create or replace function public.execute_demo_market_order(
  p_symbol text, p_side text, p_quantity numeric, p_reference_price numeric
) returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_owner uuid := auth.uid();
  v_account public.demo_trading_accounts%rowtype;
  v_quote numeric(30,8);
  v_trade public.demo_trading_trades%rowtype;
  v_base text;
  v_quote_balance numeric(30,8);
  v_base_balance numeric(30,8);
  v_balances jsonb;
begin
  if v_owner is null then raise exception 'Authentication required.'; end if;
  if p_symbol is null or p_symbol !~ '^[A-Z0-9]{2,12}USDT$' then
    raise exception 'Unsupported demo market.';
  end if;
  if p_side not in ('buy','sell') then raise exception 'Invalid order side.'; end if;
  if p_quantity is null or p_quantity <= 0 or p_quantity > 1000000 then
    raise exception 'Quantity is outside demo limits.';
  end if;
  if p_reference_price is null or p_reference_price <= 0 or p_reference_price > 10000000 then
    raise exception 'Invalid reference price.';
  end if;

  v_base := left(p_symbol, length(p_symbol) - 4);
  if v_base = 'USDT' then raise exception 'Invalid base asset.'; end if;
  v_quote := round(p_quantity * p_reference_price, 8);

  insert into public.demo_trading_accounts(owner_id) values (v_owner)
    on conflict (owner_id) do nothing;
  select * into v_account
  from public.demo_trading_accounts
  where owner_id = v_owner for update;

  v_balances := v_account.asset_balances;
  v_quote_balance := coalesce((v_balances->>'USDT')::numeric, 0);
  v_base_balance := coalesce((v_balances->>v_base)::numeric, 0);

  if p_side = 'buy' then
    if v_quote_balance < v_quote then raise exception 'Insufficient demo USDT balance.'; end if;
    v_balances := jsonb_set(v_balances, '{USDT}', to_jsonb(round(v_quote_balance-v_quote,8)), true);
    v_balances := jsonb_set(v_balances, array[v_base], to_jsonb(round(v_base_balance+p_quantity,8)), true);
  else
    if v_base_balance < p_quantity then raise exception 'Insufficient demo asset balance.'; end if;
    v_balances := jsonb_set(v_balances, '{USDT}', to_jsonb(round(v_quote_balance+v_quote,8)), true);
    v_balances := jsonb_set(v_balances, array[v_base], to_jsonb(round(v_base_balance-p_quantity,8)), true);
  end if;

  update public.demo_trading_accounts
  set asset_balances = v_balances,
      usdt = coalesce((v_balances->>'USDT')::numeric, 0),
      btc = coalesce((v_balances->>'BTC')::numeric, 0),
      eth = coalesce((v_balances->>'ETH')::numeric, 0),
      updated_at = now()
  where owner_id = v_owner returning * into v_account;

  insert into public.demo_trading_trades(owner_id,symbol,side,quantity,reference_price,quote_amount)
  values (v_owner,p_symbol,p_side,p_quantity,p_reference_price,v_quote)
  returning * into v_trade;

  return jsonb_build_object(
    'trade', jsonb_build_object('id',v_trade.id,'symbol',v_trade.symbol,'side',v_trade.side,
      'quantity',v_trade.quantity,'referencePrice',v_trade.reference_price,
      'quoteAmount',v_trade.quote_amount,'label',v_trade.execution_label,'createdAt',v_trade.created_at),
    'balances', v_balances
  );
end;
$$;

revoke all on function public.execute_demo_market_order(text,text,numeric,numeric) from public, anon;
grant execute on function public.execute_demo_market_order(text,text,numeric,numeric) to authenticated;
