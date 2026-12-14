-- BinX financial core — initial design migration.
-- Apply only to a disposable development project after review.
-- No client role receives direct write access to ledger tables.

create extension if not exists pgcrypto;
create schema if not exists private;

create type public.ledger_entry_status as enum ('draft', 'posted');
create type public.wallet_account_status as enum ('active', 'frozen', 'closed');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete restrict,
  display_name text,
  role text not null default 'customer' check (role in ('customer','support','finance_admin','compliance_admin','super_admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.currencies (
  code text primary key check (code ~ '^[A-Z]{3,8}$'),
  name text not null,
  minor_unit smallint not null check (minor_unit between 0 and 6),
  enabled boolean not null default false,
  created_at timestamptz not null default now()
);
insert into public.currencies(code,name,minor_unit,enabled) values
 ('KES','Kenyan Shilling',2,true),('USD','US Dollar',2,true),('EUR','Euro',2,true),
 ('GBP','Pound Sterling',2,true),('CAD','Canadian Dollar',2,false),('AUD','Australian Dollar',2,false),
 ('ZAR','South African Rand',2,false),('UGX','Ugandan Shilling',0,false),('TZS','Tanzanian Shilling',2,false),
 ('NGN','Nigerian Naira',2,false)
on conflict (code) do nothing;

create table public.wallet_accounts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  currency_code text not null references public.currencies(code),
  status public.wallet_account_status not null default 'active',
  created_at timestamptz not null default now(),
  unique(owner_id,currency_code),
  unique(id,currency_code)
);

create table public.ledger_accounts (
  id uuid primary key default gen_random_uuid(),
  account_code text not null unique,
  name text not null,
  currency_code text not null references public.currencies(code),
  account_type text not null check (account_type in ('asset','liability','equity','income','expense')),
  wallet_account_id uuid,
  is_system boolean not null default false,
  created_at timestamptz not null default now(),
  foreign key(wallet_account_id,currency_code) references public.wallet_accounts(id,currency_code),
  check ((wallet_account_id is null) or account_type = 'liability')
);

create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  idempotency_key text not null unique,
  event_type text not null,
  external_reference text,
  status public.ledger_entry_status not null default 'draft',
  description text not null,
  initiated_by uuid references public.profiles(id),
  posted_at timestamptz,
  created_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb
);

create table public.journal_lines (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.journal_entries(id) on delete restrict,
  ledger_account_id uuid not null references public.ledger_accounts(id) on delete restrict,
  currency_code text not null references public.currencies(code),
  debit_minor bigint not null default 0 check (debit_minor >= 0),
  credit_minor bigint not null default 0 check (credit_minor >= 0),
  created_at timestamptz not null default now(),
  check ((debit_minor > 0 and credit_minor = 0) or (credit_minor > 0 and debit_minor = 0))
);
create index journal_lines_entry_idx on public.journal_lines(entry_id);
create index journal_lines_account_idx on public.journal_lines(ledger_account_id, currency_code);
create index journal_entries_external_ref_idx on public.journal_entries(external_reference);

-- Block inserts, updates and deletes against a posted journal.
create or replace function private.prevent_posted_journal_line_mutation()
returns trigger language plpgsql set search_path = '' as $$
declare target_entry_id uuid; entry_status public.ledger_entry_status;
begin
  if tg_op = 'DELETE' then target_entry_id := old.entry_id;
  else target_entry_id := new.entry_id; end if;
  select status into entry_status from public.journal_entries where id = target_entry_id;
  if entry_status = 'posted' then raise exception 'Posted journal lines are immutable'; end if;
  if tg_op = 'DELETE' then return old; else return new; end if;
end;
$$;
create trigger journal_lines_immutable
before insert or update or delete on public.journal_lines
for each row execute function private.prevent_posted_journal_line_mutation();

create or replace function private.prevent_posted_journal_entry_mutation()
returns trigger language plpgsql set search_path = '' as $$
begin
  if old.status = 'posted' then raise exception 'Posted journal entries are immutable'; end if;
  return old;
end;
$$;
create trigger journal_entries_immutable
before update or delete on public.journal_entries
for each row execute function private.prevent_posted_journal_entry_mutation();

create or replace function private.validate_posted_journal()
returns trigger language plpgsql set search_path = '' as $$
declare currency_count integer; unbalanced_count integer;
begin
  if new.status = 'posted' and old.status <> 'posted' then
    select count(*), count(*) filter (where totals.debits <> totals.credits)
      into currency_count, unbalanced_count
    from (
      select currency_code, sum(debit_minor) debits, sum(credit_minor) credits
      from public.journal_lines where entry_id = new.id group by currency_code
    ) totals;
    if currency_count = 0 or unbalanced_count <> 0 then
      raise exception 'Cannot post an empty or unbalanced journal entry';
    end if;
    if exists (
      select 1 from public.journal_lines jl
      join public.ledger_accounts la on la.id = jl.ledger_account_id
      where jl.entry_id = new.id and jl.currency_code <> la.currency_code
    ) then raise exception 'Journal line currency does not match ledger account currency'; end if;
    new.posted_at := now();
  end if;
  return new;
end;
$$;
create trigger journal_posting_guard
before update of status on public.journal_entries
for each row execute function private.validate_posted_journal();

create table public.payment_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  provider_event_id text not null,
  merchant_request_id text,
  checkout_request_id text,
  account_reference text,
  amount_minor bigint not null check (amount_minor > 0),
  currency_code text not null references public.currencies(code),
  provider_status text not null,
  verified_at timestamptz,
  processed_at timestamptz,
  journal_entry_id uuid references public.journal_entries(id),
  received_at timestamptz not null default now(),
  raw_payload jsonb not null default '{}'::jsonb,
  unique(provider,provider_event_id)
);

create table public.deposit_intents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id),
  requested_amount_minor bigint not null check (requested_amount_minor > 0),
  requested_currency text not null references public.currencies(code),
  credit_currency text not null references public.currencies(code),
  quote_rate numeric(30,12),
  quote_source text,
  quote_observed_at timestamptz,
  quote_expires_at timestamptz,
  status text not null default 'pending' check (status in ('pending','submitted','confirmed','failed','expired','reconciled')),
  provider_reference text unique,
  idempotency_key text not null unique,
  created_at timestamptz not null default now()
);

create table public.withdrawal_requests (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id),
  wallet_account_id uuid not null references public.wallet_accounts(id),
  currency_code text not null references public.currencies(code),
  amount_minor bigint not null check (amount_minor > 0),
  fee_minor bigint not null default 0 check (fee_minor >= 0),
  status text not null default 'requested' check (status in ('requested','reserved','approved','rejected','processing','paid','failed','cancelled')),
  idempotency_key text not null unique,
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  provider_reference text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.exchange_rate_snapshots (
  id uuid primary key default gen_random_uuid(),
  base_currency text not null references public.currencies(code),
  quote_currency text not null references public.currencies(code),
  rate numeric(30,12) not null check (rate > 0),
  source text not null,
  observed_at timestamptz not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  check (base_currency <> quote_currency),
  check (expires_at > observed_at)
);

create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  action text not null,
  target_type text not null,
  target_id text,
  request_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.currencies enable row level security;
alter table public.wallet_accounts enable row level security;
alter table public.ledger_accounts enable row level security;
alter table public.journal_entries enable row level security;
alter table public.journal_lines enable row level security;
alter table public.payment_events enable row level security;
alter table public.deposit_intents enable row level security;
alter table public.withdrawal_requests enable row level security;
alter table public.exchange_rate_snapshots enable row level security;
alter table public.audit_events enable row level security;

create policy "profiles_read_self" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "currencies_read_enabled" on public.currencies for select to authenticated using (enabled);
create policy "wallets_read_self" on public.wallet_accounts for select to authenticated using ((select auth.uid()) = owner_id);
create policy "deposits_read_self" on public.deposit_intents for select to authenticated using ((select auth.uid()) = owner_id);
create policy "withdrawals_read_self" on public.withdrawal_requests for select to authenticated using ((select auth.uid()) = owner_id);
create policy "rates_read_recent" on public.exchange_rate_snapshots for select to authenticated using (expires_at > now());

revoke all on public.ledger_accounts, public.journal_entries, public.journal_lines,
  public.payment_events, public.audit_events from anon, authenticated;
revoke insert, update, delete on public.wallet_accounts, public.deposit_intents,
  public.withdrawal_requests from anon, authenticated;


-- Create a minimal customer profile at signup. The role is always the database
-- default ('customer'); user-editable metadata is never used for authorization.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles(id, display_name)
  values (new.id, nullif(new.raw_user_meta_data ->> 'display_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function private.handle_new_user();
