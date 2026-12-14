-- BinX transactional wallet and withdrawal controls.
-- These routines are server-only and must be called from an authenticated,
-- audited backend after verifying the caller's Supabase session.

alter table public.withdrawal_requests
  add constraint withdrawal_wallet_currency_fk
  foreign key (wallet_account_id, currency_code)
  references public.wallet_accounts(id, currency_code);

alter table public.withdrawal_requests
  add column review_reason text,
  add column paid_at timestamptz,
  add column payout_verified_at timestamptz;

create unique index ledger_accounts_one_wallet_ledger_idx
  on public.ledger_accounts(wallet_account_id, currency_code)
  where wallet_account_id is not null;

-- System ledger accounts are book accounts only. They are not proof that
-- safeguarded cash or crypto reserves exist; reconciliation must establish that.
insert into public.ledger_accounts(account_code, name, currency_code, account_type, is_system)
select 'ASSET:SETTLEMENT:' || code, 'Safeguarded settlement asset — ' || code, code, 'asset', true
from public.currencies
on conflict (account_code) do nothing;

insert into public.ledger_accounts(account_code, name, currency_code, account_type, is_system)
select 'INCOME:WITHDRAWAL_FEE:' || code, 'Withdrawal fee income — ' || code, code, 'income', true
from public.currencies
on conflict (account_code) do nothing;

create or replace function public.open_wallet_account(p_owner_id uuid, p_currency_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_wallet_id uuid;
  v_status public.wallet_account_status;
begin
  if p_owner_id is null or p_currency_code !~ '^[A-Z]{3}$' then
    raise exception 'Invalid wallet owner or currency';
  end if;
  if not exists (select 1 from public.profiles where id = p_owner_id) then
    raise exception 'Customer profile does not exist';
  end if;
  if not exists (select 1 from public.currencies where code = p_currency_code and enabled) then
    raise exception 'Currency is not enabled';
  end if;

  insert into public.wallet_accounts(owner_id, currency_code)
  values (p_owner_id, p_currency_code)
  on conflict (owner_id, currency_code) do nothing
  returning id into v_wallet_id;

  if v_wallet_id is null then
    select id, status into v_wallet_id, v_status
    from public.wallet_accounts
    where owner_id = p_owner_id and currency_code = p_currency_code
    for update;
    if v_status <> 'active' then raise exception 'Wallet account is not active'; end if;
  end if;

  insert into public.ledger_accounts(account_code, name, currency_code, account_type, wallet_account_id)
  values (
    'WALLET:' || v_wallet_id::text,
    'Customer wallet liability — ' || p_currency_code,
    p_currency_code,
    'liability',
    v_wallet_id
  )
  on conflict (account_code) do nothing;

  if not exists (
    select 1 from public.ledger_accounts
    where wallet_account_id = v_wallet_id and currency_code = p_currency_code and account_type = 'liability'
  ) then
    raise exception 'Wallet liability ledger account could not be created';
  end if;

  return v_wallet_id;
end;
$$;

create or replace function public.reserve_withdrawal(
  p_owner_id uuid,
  p_wallet_account_id uuid,
  p_amount_minor bigint,
  p_fee_minor bigint,
  p_idempotency_key text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_wallet record;
  v_ledger_account_id uuid;
  v_balance numeric;
  v_reserved numeric;
  v_existing public.withdrawal_requests%rowtype;
  v_request_id uuid;
begin
  if p_owner_id is null or p_wallet_account_id is null
     or p_amount_minor is null or p_amount_minor <= 0
     or p_fee_minor is null or p_fee_minor < 0
     or p_amount_minor > 9223372036854775807 - p_fee_minor
     or p_idempotency_key is null or length(p_idempotency_key) < 8 or length(p_idempotency_key) > 128 then
    raise exception 'Invalid withdrawal request';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_idempotency_key, 0));

  select * into v_existing
  from public.withdrawal_requests
  where idempotency_key = p_idempotency_key;

  if found then
    if v_existing.owner_id <> p_owner_id
       or v_existing.wallet_account_id <> p_wallet_account_id
       or v_existing.amount_minor <> p_amount_minor
       or v_existing.fee_minor <> p_fee_minor then
      raise exception 'Idempotency key was already used for a different withdrawal';
    end if;
    return v_existing.id;
  end if;

  select id, owner_id, currency_code, status
  into v_wallet
  from public.wallet_accounts
  where id = p_wallet_account_id
  for update;

  if not found or v_wallet.owner_id <> p_owner_id then
    raise exception 'Wallet account does not belong to this customer';
  end if;
  if v_wallet.status <> 'active' then raise exception 'Wallet account is not active'; end if;

  select id into v_ledger_account_id
  from public.ledger_accounts
  where wallet_account_id = p_wallet_account_id
    and currency_code = v_wallet.currency_code
    and account_type = 'liability';

  if v_ledger_account_id is null then raise exception 'Wallet ledger account is missing'; end if;

  select coalesce(sum(jl.credit_minor - jl.debit_minor), 0)
  into v_balance
  from public.journal_lines jl
  join public.journal_entries je on je.id = jl.entry_id
  where jl.ledger_account_id = v_ledger_account_id
    and jl.currency_code = v_wallet.currency_code
    and je.status = 'posted';

  select coalesce(sum(amount_minor + fee_minor), 0)
  into v_reserved
  from public.withdrawal_requests
  where wallet_account_id = p_wallet_account_id
    and status in ('reserved', 'approved', 'processing');

  if v_balance - v_reserved < p_amount_minor::numeric + p_fee_minor::numeric then
    raise exception 'Insufficient available balance';
  end if;

  insert into public.withdrawal_requests(
    owner_id, wallet_account_id, currency_code, amount_minor, fee_minor,
    status, idempotency_key
  )
  values (
    p_owner_id, p_wallet_account_id, v_wallet.currency_code, p_amount_minor,
    p_fee_minor, 'reserved', p_idempotency_key
  )
  returning id into v_request_id;

  insert into public.audit_events(actor_id, action, target_type, target_id, details)
  values (
    p_owner_id, 'withdrawal.reserved', 'withdrawal', v_request_id::text,
    pg_catalog.jsonb_build_object('currency', v_wallet.currency_code, 'amount_minor', p_amount_minor, 'fee_minor', p_fee_minor)
  );

  return v_request_id;
end;
$$;

create or replace function public.review_withdrawal(
  p_withdrawal_id uuid,
  p_admin_id uuid,
  p_decision text,
  p_reason text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text;
  v_request public.withdrawal_requests%rowtype;
  v_new_status text;
begin
  if p_decision is null or p_decision not in ('approve', 'reject') then raise exception 'Decision must be approve or reject'; end if;
  if p_reason is not null and length(p_reason) > 500 then raise exception 'Review reason is too long'; end if;

  select role into v_role from public.profiles where id = p_admin_id;
  if v_role is null or v_role not in ('finance_admin', 'super_admin') then
    raise exception 'Administrator is not authorized to review withdrawals';
  end if;

  select * into v_request
  from public.withdrawal_requests
  where id = p_withdrawal_id
  for update;
  if not found then raise exception 'Withdrawal request not found'; end if;

  v_new_status := case when p_decision = 'approve' then 'approved' else 'rejected' end;

  if v_request.status = v_new_status then return v_new_status; end if;
  if v_request.status <> 'reserved' then raise exception 'Withdrawal is not awaiting review'; end if;

  update public.withdrawal_requests
  set status = v_new_status,
      reviewed_by = p_admin_id,
      reviewed_at = now(),
      review_reason = p_reason,
      updated_at = now()
  where id = p_withdrawal_id;

  insert into public.audit_events(actor_id, action, target_type, target_id, details)
  values (
    p_admin_id, 'withdrawal.' || p_decision, 'withdrawal', p_withdrawal_id::text,
    pg_catalog.jsonb_build_object('reason', p_reason, 'owner_id', v_request.owner_id)
  );

  -- Rejected requests stop reserving funds because only reserved/approved/
  -- processing requests are counted in reserve_withdrawal.
  return v_new_status;
end;
$$;

create or replace function public.complete_withdrawal(
  p_withdrawal_id uuid,
  p_provider_reference text,
  p_payout_verified_at timestamptz,
  p_actor_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request public.withdrawal_requests%rowtype;
  v_actor_role text;
  v_wallet_ledger_id uuid;
  v_cash_ledger_id uuid;
  v_fee_ledger_id uuid;
  v_entry_id uuid;
  v_entry_status public.ledger_entry_status;
begin
  if p_provider_reference is null or length(p_provider_reference) < 3 or length(p_provider_reference) > 128
     or p_payout_verified_at is null or p_payout_verified_at > now() then
    raise exception 'A verified provider payout reference and timestamp are required';
  end if;

  if p_actor_id is not null then
    select role into v_actor_role from public.profiles where id = p_actor_id;
    if v_actor_role is null or v_actor_role not in ('finance_admin', 'super_admin') then
      raise exception 'Actor is not authorized to complete a withdrawal';
    end if;
  end if;

  select * into v_request
  from public.withdrawal_requests
  where id = p_withdrawal_id
  for update;
  if not found then raise exception 'Withdrawal request not found'; end if;

  if v_request.status = 'paid' then
    if v_request.provider_reference = p_provider_reference then
      select id into v_entry_id
      from public.journal_entries
      where idempotency_key = 'withdrawal-paid:' || p_withdrawal_id::text;
      if v_entry_id is null then raise exception 'Paid withdrawal is missing its journal entry'; end if;
      return v_entry_id;
    end if;
    raise exception 'Withdrawal is already paid with a different provider reference';
  end if;
  if v_request.status not in ('approved', 'processing') then
    raise exception 'Withdrawal must be approved before payout completion';
  end if;

  select id into v_wallet_ledger_id
  from public.ledger_accounts
  where wallet_account_id = v_request.wallet_account_id
    and currency_code = v_request.currency_code
    and account_type = 'liability';

  select id into v_cash_ledger_id
  from public.ledger_accounts
  where account_code = 'ASSET:SETTLEMENT:' || v_request.currency_code
    and currency_code = v_request.currency_code
    and account_type = 'asset';

  select id into v_fee_ledger_id
  from public.ledger_accounts
  where account_code = 'INCOME:WITHDRAWAL_FEE:' || v_request.currency_code
    and currency_code = v_request.currency_code
    and account_type = 'income';

  if v_wallet_ledger_id is null or v_cash_ledger_id is null or v_fee_ledger_id is null then
    raise exception 'Required wallet or system ledger account is missing';
  end if;

  insert into public.journal_entries(
    idempotency_key, event_type, external_reference, status, description, initiated_by
  )
  values (
    'withdrawal-paid:' || p_withdrawal_id::text,
    'withdrawal_paid',
    p_provider_reference,
    'draft',
    'Verified withdrawal payout',
    p_actor_id
  )
  on conflict (idempotency_key) do nothing;

  select id, status into v_entry_id, v_entry_status
  from public.journal_entries
  where idempotency_key = 'withdrawal-paid:' || p_withdrawal_id::text
  for update;

  if v_entry_status = 'draft' then
    insert into public.journal_lines(entry_id, ledger_account_id, currency_code, debit_minor, credit_minor)
    values
      (v_entry_id, v_wallet_ledger_id, v_request.currency_code, v_request.amount_minor + v_request.fee_minor, 0),
      (v_entry_id, v_cash_ledger_id, v_request.currency_code, 0, v_request.amount_minor);

    if v_request.fee_minor > 0 then
      insert into public.journal_lines(entry_id, ledger_account_id, currency_code, debit_minor, credit_minor)
      values (v_entry_id, v_fee_ledger_id, v_request.currency_code, 0, v_request.fee_minor);
    end if;

    update public.journal_entries set status = 'posted' where id = v_entry_id;
  elsif v_entry_status <> 'posted' then
    raise exception 'Withdrawal journal entry is in an invalid state';
  end if;

  update public.withdrawal_requests
  set status = 'paid',
      provider_reference = p_provider_reference,
      payout_verified_at = p_payout_verified_at,
      paid_at = now(),
      updated_at = now()
  where id = p_withdrawal_id;

  insert into public.audit_events(actor_id, action, target_type, target_id, details)
  values (
    p_actor_id, 'withdrawal.paid', 'withdrawal', p_withdrawal_id::text,
    pg_catalog.jsonb_build_object('provider_reference', p_provider_reference, 'journal_entry_id', v_entry_id)
  );

  return v_entry_id;
end;
$$;

revoke all on function public.open_wallet_account(uuid, text) from public, anon, authenticated;
revoke all on function public.reserve_withdrawal(uuid, uuid, bigint, bigint, text) from public, anon, authenticated;
revoke all on function public.review_withdrawal(uuid, uuid, text, text) from public, anon, authenticated;
revoke all on function public.complete_withdrawal(uuid, text, timestamptz, uuid) from public, anon, authenticated;

grant execute on function public.open_wallet_account(uuid, text) to service_role;
grant execute on function public.reserve_withdrawal(uuid, uuid, bigint, bigint, text) to service_role;
grant execute on function public.review_withdrawal(uuid, uuid, text, text) to service_role;
grant execute on function public.complete_withdrawal(uuid, text, timestamptz, uuid) to service_role;
