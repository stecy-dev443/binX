-- BinX spot trading foundation.
-- Safe-by-default: this migration creates records and controls only.
-- It does NOT enable order execution, reserve customer funds, or connect external liquidity.

create extension if not exists pgcrypto;

create table if not exists public.trading_markets (
  id uuid primary key default gen_random_uuid(),
  symbol text not null unique check (symbol ~ '^[A-Z0-9]{2,24}_[A-Z0-9]{2,24}$'),
  base_asset text not null check (base_asset ~ '^[A-Z0-9]{2,12}$'),
  quote_asset text not null check (quote_asset ~ '^[A-Z0-9]{2,12}$'),
  price_scale smallint not null check (price_scale between 0 and 18),
  quantity_scale smallint not null check (quantity_scale between 0 and 18),
  min_quantity_atoms numeric(78,0) not null check (min_quantity_atoms > 0),
  max_quantity_atoms numeric(78,0) not null check (max_quantity_atoms >= min_quantity_atoms),
  price_band_bps integer not null default 500 check (price_band_bps between 1 and 10000),
  market_status text not null default 'disabled' check (market_status in ('disabled','post_only','limit_only','active','cancel_only')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (base_asset <> quote_asset)
);

create table if not exists public.trading_execution_controls (
  id boolean primary key default true check (id),
  order_entry_enabled boolean not null default false,
  internal_matching_enabled boolean not null default false,
  external_routing_enabled boolean not null default false,
  withdrawals_for_trading_enabled boolean not null default false,
  kill_switch_reason text not null default 'Trading is not yet approved for live execution.',
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);
insert into public.trading_execution_controls(id) values (true) on conflict (id) do nothing;

create table if not exists public.trading_risk_limits (
  id uuid primary key default gen_random_uuid(),
  market_id uuid references public.trading_markets(id) on delete restrict,
  max_order_notional_quote_atoms numeric(78,0) not null check (max_order_notional_quote_atoms > 0),
  max_open_orders_per_user integer not null check (max_open_orders_per_user between 1 and 1000),
  max_open_notional_quote_atoms numeric(78,0) not null check (max_open_notional_quote_atoms > 0),
  max_price_deviation_bps integer not null check (max_price_deviation_bps between 1 and 10000),
  enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique nulls not distinct (market_id)
);

create table if not exists public.trading_orders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  market_id uuid not null references public.trading_markets(id) on delete restrict,
  client_order_id text not null check (length(client_order_id) between 8 and 128),
  side text not null check (side in ('buy','sell')),
  order_type text not null check (order_type in ('limit','market')),
  time_in_force text not null check (time_in_force in ('GTC','IOC','FOK')),
  limit_price_ticks numeric(78,0),
  original_quantity_atoms numeric(78,0) not null check (original_quantity_atoms > 0),
  remaining_quantity_atoms numeric(78,0) not null check (remaining_quantity_atoms >= 0 and remaining_quantity_atoms <= original_quantity_atoms),
  status text not null default 'pending_risk' check (status in ('pending_risk','accepted','partially_filled','filled','cancel_pending','cancelled','rejected','expired')),
  sequence_no bigint generated always as identity unique,
  idempotency_key text not null unique check (length(idempotency_key) between 8 and 128),
  rejection_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(owner_id, client_order_id),
  check ((order_type = 'limit' and limit_price_ticks is not null and limit_price_ticks > 0)
      or (order_type = 'market' and limit_price_ticks is null)),
  check (order_type <> 'market' or time_in_force in ('IOC','FOK'))
);

create index if not exists trading_orders_user_recent_idx on public.trading_orders(owner_id, created_at desc);
create index if not exists trading_orders_book_idx on public.trading_orders(market_id, side, limit_price_ticks, sequence_no)
  where status in ('accepted','partially_filled') and remaining_quantity_atoms > 0;

create table if not exists public.trading_fills (
  id uuid primary key default gen_random_uuid(),
  market_id uuid not null references public.trading_markets(id) on delete restrict,
  maker_order_id uuid not null references public.trading_orders(id) on delete restrict,
  taker_order_id uuid not null references public.trading_orders(id) on delete restrict,
  maker_owner_id uuid not null references public.profiles(id) on delete restrict,
  taker_owner_id uuid not null references public.profiles(id) on delete restrict,
  price_ticks numeric(78,0) not null check (price_ticks > 0),
  quantity_atoms numeric(78,0) not null check (quantity_atoms > 0),
  quote_notional_atoms numeric(78,0) not null check (quote_notional_atoms > 0),
  maker_fee_quote_atoms numeric(78,0) not null default 0 check (maker_fee_quote_atoms >= 0),
  taker_fee_quote_atoms numeric(78,0) not null default 0 check (taker_fee_quote_atoms >= 0),
  settlement_status text not null default 'unsettled' check (settlement_status in ('unsettled','settled','failed','reversed')),
  created_at timestamptz not null default now(),
  settled_at timestamptz,
  check (maker_order_id <> taker_order_id),
  check (maker_owner_id <> taker_owner_id)
);

create index if not exists trading_fills_maker_idx on public.trading_fills(maker_owner_id, created_at desc);
create index if not exists trading_fills_taker_idx on public.trading_fills(taker_owner_id, created_at desc);
create index if not exists trading_fills_market_recent_idx on public.trading_fills(market_id, created_at desc);

create table if not exists public.trading_order_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.trading_orders(id) on delete restrict,
  actor_id uuid references public.profiles(id),
  event_type text not null check (event_type in ('submitted','risk_accepted','risk_rejected','rested','partially_filled','filled','cancel_requested','cancelled','expired','settlement_failed','settled')),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists trading_order_events_order_idx on public.trading_order_events(order_id, id);

-- RLS allows customers to inspect only their own order and fill history.
-- All writes are reserved for audited server-side execution functions.
alter table public.trading_markets enable row level security;
alter table public.trading_execution_controls enable row level security;
alter table public.trading_risk_limits enable row level security;
alter table public.trading_orders enable row level security;
alter table public.trading_fills enable row level security;
alter table public.trading_order_events enable row level security;

drop policy if exists trading_markets_read_enabled on public.trading_markets;
create policy trading_markets_read_enabled on public.trading_markets
  for select to authenticated using (market_status <> 'disabled');

drop policy if exists trading_orders_read_own on public.trading_orders;
create policy trading_orders_read_own on public.trading_orders
  for select to authenticated using ((select auth.uid()) = owner_id);

drop policy if exists trading_fills_read_participant on public.trading_fills;
create policy trading_fills_read_participant on public.trading_fills
  for select to authenticated using ((select auth.uid()) in (maker_owner_id, taker_owner_id));

drop policy if exists trading_order_events_read_own on public.trading_order_events;
create policy trading_order_events_read_own on public.trading_order_events
  for select to authenticated using (
    exists (
      select 1 from public.trading_orders o
      where o.id = trading_order_events.order_id and o.owner_id = (select auth.uid())
    )
  );

revoke all on public.trading_markets, public.trading_execution_controls,
  public.trading_risk_limits, public.trading_orders, public.trading_fills,
  public.trading_order_events from anon, authenticated;

grant select on public.trading_markets, public.trading_orders,
  public.trading_fills, public.trading_order_events to authenticated;

revoke all on public.trading_execution_controls, public.trading_risk_limits from anon, authenticated;
