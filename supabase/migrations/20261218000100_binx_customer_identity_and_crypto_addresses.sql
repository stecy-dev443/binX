-- BinX customer identity and crypto deposit-address registry.
-- IDs are assigned by the database and are stable, unique, and non-secret.
create sequence if not exists public.binx_customer_id_seq start with 100001;

alter table public.profiles
  add column if not exists customer_id text unique,
  add column if not exists username text,
  add column if not exists phone_number text,
  add column if not exists country_code text,
  add column if not exists avatar_url text;

create or replace function private.assign_binx_customer_id()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.customer_id is null or btrim(new.customer_id) = '' then
    new.customer_id := 'BX' || lpad(nextval('public.binx_customer_id_seq')::text, 8, '0');
  end if;
  return new;
end;
$$;

revoke all on function private.assign_binx_customer_id() from public, anon, authenticated;
drop trigger if exists profiles_assign_customer_id on public.profiles;
create trigger profiles_assign_customer_id
before insert or update of customer_id on public.profiles
for each row execute function private.assign_binx_customer_id();

update public.profiles
set customer_id = 'BX' || lpad(nextval('public.binx_customer_id_seq')::text, 8, '0')
where customer_id is null;

alter table public.profiles alter column customer_id set not null;
create unique index if not exists profiles_customer_id_idx on public.profiles(customer_id);

-- Address registry only stores externally provisioned, verified deposit destinations.
-- No example/fake addresses are seeded. Wallet keys must never be stored here.
create table if not exists public.crypto_deposit_addresses (
  id uuid primary key default gen_random_uuid(),
  asset_code text not null check (asset_code ~ '^[A-Z0-9]{2,12}$'),
  network_code text not null check (network_code ~ '^[A-Z0-9_-]{2,24}$'),
  address text not null,
  memo_label text,
  owner_id uuid references public.profiles(id) on delete restrict,
  is_active boolean not null default false,
  verified_at timestamptz,
  provider text not null,
  created_at timestamptz not null default now(),
  unique(asset_code, network_code, address)
);

alter table public.crypto_deposit_addresses enable row level security;
revoke all on public.crypto_deposit_addresses from anon, authenticated;
grant select on public.crypto_deposit_addresses to service_role;
create index if not exists crypto_deposit_addresses_owner_idx
  on public.crypto_deposit_addresses(owner_id, asset_code, network_code)
  where is_active = true and verified_at is not null;

-- Backfill profile IDs for existing customers and newly created accounts.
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
