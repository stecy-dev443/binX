-- Replace opaque alphanumeric customer IDs with short, globally unique numeric IDs.
-- The sequence is database-owned, monotonic and never reset; deleted IDs are not reused.
create sequence if not exists public.binx_customer_id_seq start with 100001;

select setval(
  'public.binx_customer_id_seq',
  greatest((select last_value from public.binx_customer_id_seq), 100000),
  true
);

create or replace function private.assign_binx_customer_id()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  next_customer_number bigint;
begin
  if new.customer_id is null or btrim(new.customer_id) = '' then
    next_customer_number := nextval('public.binx_customer_id_seq');
    if next_customer_number > 999999 then
      raise exception 'BinX six-digit customer ID space exhausted';
    end if;
    new.customer_id := lpad(next_customer_number::text, 6, '0');
  end if;
  return new;
end;
$$;

revoke all on function private.assign_binx_customer_id() from public, anon, authenticated;

-- Preserve every existing account while assigning each a fresh numeric ID.
update public.profiles
set customer_id = lpad(nextval('public.binx_customer_id_seq')::text, 6, '0');

alter table public.profiles
  drop constraint if exists profiles_customer_id_numeric_chk;
alter table public.profiles
  add constraint profiles_customer_id_numeric_chk
  check (customer_id ~ '^[0-9]{6}$');

create unique index if not exists profiles_customer_id_idx
  on public.profiles(customer_id);
