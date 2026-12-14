-- KES M-Pesa withdrawal destination and owner-controlled fee schedule.
-- Fee settings are disabled until an owner/admin approves a schedule.

alter table public.withdrawal_requests add column destination_phone text;

create table public.withdrawal_fee_settings (
  currency_code text primary key references public.currencies(code),
  fee_minor bigint not null default 0 check (fee_minor >= 0),
  enabled boolean not null default false,
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now()
);

insert into public.withdrawal_fee_settings(currency_code, fee_minor, enabled)
select code, 0, false from public.currencies
on conflict (currency_code) do nothing;

alter table public.withdrawal_fee_settings enable row level security;
revoke all on public.withdrawal_fee_settings from anon, authenticated;

create or replace function public.get_withdrawal_fee(p_currency_code text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (
      select pg_catalog.jsonb_build_object(
        'enabled', wfs.enabled,
        'feeMinor', wfs.fee_minor::text
      )
      from public.withdrawal_fee_settings wfs
      where wfs.currency_code = p_currency_code
    ),
    pg_catalog.jsonb_build_object('enabled', false, 'feeMinor', '0')
  );
$$;

create or replace function public.set_withdrawal_fee(
  p_currency_code text,
  p_fee_minor bigint,
  p_enabled boolean,
  p_admin_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare v_role text;
begin
  if p_currency_code is null or p_fee_minor is null or p_fee_minor < 0 or p_enabled is null or p_admin_id is null then
    raise exception 'Invalid withdrawal fee configuration';
  end if;
  select role into v_role from public.profiles where id = p_admin_id;
  if v_role is null or v_role not in ('finance_admin', 'super_admin') then
    raise exception 'Administrator is not authorized to configure withdrawal fees';
  end if;
  if not exists (select 1 from public.currencies where code = p_currency_code) then
    raise exception 'Unknown currency';
  end if;

  insert into public.withdrawal_fee_settings(currency_code, fee_minor, enabled, updated_by, updated_at)
  values (p_currency_code, p_fee_minor, p_enabled, p_admin_id, now())
  on conflict (currency_code) do update
  set fee_minor = excluded.fee_minor,
      enabled = excluded.enabled,
      updated_by = excluded.updated_by,
      updated_at = now();

  insert into public.audit_events(actor_id, action, target_type, target_id, details)
  values (
    p_admin_id, 'withdrawal_fee.updated', 'currency', p_currency_code,
    pg_catalog.jsonb_build_object('fee_minor', p_fee_minor, 'enabled', p_enabled)
  );
end;
$$;

create or replace function public.reserve_mpesa_withdrawal(
  p_owner_id uuid,
  p_wallet_account_id uuid,
  p_amount_minor bigint,
  p_fee_minor bigint,
  p_destination_phone text,
  p_idempotency_key text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_configured_fee bigint;
  v_request_id uuid;
  v_existing_phone text;
  v_digit_index integer;
begin
  if p_destination_phone is null or pg_catalog.length(p_destination_phone) <> 12
     or pg_catalog.left(p_destination_phone, 3) <> '254'
     or pg_catalog.substr(p_destination_phone, 4, 1) not in ('7','1') then
    raise exception 'Invalid Kenyan M-Pesa destination number';
  end if;
  for v_digit_index in 5..12 loop
    if pg_catalog.substr(p_destination_phone, v_digit_index, 1) < '0'
       or pg_catalog.substr(p_destination_phone, v_digit_index, 1) > '9' then
      raise exception 'Invalid Kenyan M-Pesa destination number';
    end if;
  end loop;

  if not exists (
    select 1 from public.wallet_accounts
    where id = p_wallet_account_id and owner_id = p_owner_id
      and currency_code = 'KES' and status = 'active'
  ) then
    raise exception 'Active KES wallet does not belong to this customer';
  end if;

  select fee_minor into v_configured_fee
  from public.withdrawal_fee_settings
  where currency_code = 'KES' and enabled;

  if not found then raise exception 'KES withdrawal fee schedule is not enabled'; end if;
  if p_fee_minor is distinct from v_configured_fee then
    raise exception 'Withdrawal fee does not match the configured schedule';
  end if;

  v_request_id := public.reserve_withdrawal(
    p_owner_id, p_wallet_account_id, p_amount_minor, p_fee_minor, p_idempotency_key
  );

  select destination_phone into v_existing_phone
  from public.withdrawal_requests
  where id = v_request_id
  for update;

  if v_existing_phone is not null and v_existing_phone <> p_destination_phone then
    raise exception 'Idempotency key was already used with a different payout destination';
  end if;

  update public.withdrawal_requests
  set destination_phone = p_destination_phone, updated_at = now()
  where id = v_request_id and destination_phone is null;

  return v_request_id;
end;
$$;

create or replace function public.get_customer_withdrawals(p_owner_id uuid, p_limit integer default 30)
returns table (
  id uuid,
  currency_code text,
  minor_unit smallint,
  amount_minor text,
  fee_minor text,
  status text,
  created_at timestamptz,
  reviewed_at timestamptz,
  paid_at timestamptz,
  provider_reference text,
  review_reason text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    wr.id,
    wr.currency_code,
    c.minor_unit,
    wr.amount_minor::text,
    wr.fee_minor::text,
    wr.status,
    wr.created_at,
    wr.reviewed_at,
    wr.paid_at,
    wr.provider_reference,
    wr.review_reason
  from public.withdrawal_requests wr
  join public.currencies c on c.code = wr.currency_code
  where wr.owner_id = p_owner_id
  order by wr.created_at desc
  limit greatest(1, least(coalesce(p_limit, 30), 100));
$$;

revoke all on function public.get_withdrawal_fee(text) from public, anon, authenticated;
revoke all on function public.set_withdrawal_fee(text, bigint, boolean, uuid) from public, anon, authenticated;
revoke all on function public.reserve_mpesa_withdrawal(uuid, uuid, bigint, bigint, text, text) from public, anon, authenticated;
revoke all on function public.get_customer_withdrawals(uuid, integer) from public, anon, authenticated;

grant execute on function public.get_withdrawal_fee(text) to service_role;
grant execute on function public.set_withdrawal_fee(text, bigint, boolean, uuid) to service_role;
grant execute on function public.reserve_mpesa_withdrawal(uuid, uuid, bigint, bigint, text, text) to service_role;
grant execute on function public.get_customer_withdrawals(uuid, integer) to service_role;
