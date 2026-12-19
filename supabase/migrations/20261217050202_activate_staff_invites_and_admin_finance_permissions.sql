-- Activate invited staff only after Supabase confirms their email.
create or replace function private.sync_owner_role()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare normalized_email text; was_owner boolean := false; is_owner boolean := false; invited_role text;
begin
  normalized_email := lower(coalesce(new.email, ''));
  if tg_op = 'UPDATE' and old.email is distinct from new.email then
    select exists (select 1 from private.owner_allowlist oa
      where oa.email = lower(coalesce(old.email, ''))) into was_owner;
    if was_owner then
      update public.profiles set role = 'customer', staff_status = 'active', updated_at = now()
      where id = new.id and role = 'super_admin';
    end if;
  end if;
  if new.email_confirmed_at is not null then
    select exists (select 1 from private.owner_allowlist oa
      where oa.email = normalized_email and oa.role = 'super_admin') into is_owner;
    if is_owner then
      insert into public.profiles(id, role, staff_status) values (new.id, 'super_admin', 'active')
      on conflict (id) do update set role = 'super_admin', staff_status = 'active', updated_at = now();
    else
      select si.role into invited_role from public.staff_invitations si
      where lower(si.email) = normalized_email and si.status = 'invited' limit 1;
      if invited_role is not null then
        update public.profiles set role = invited_role, staff_status = 'active', updated_at = now()
        where id = new.id;
        update public.staff_invitations
        set status = 'accepted', auth_user_id = new.id, accepted_at = now()
        where lower(email) = normalized_email and status = 'invited';
      end if;
    end if;
  end if;
  return new;
end;
$$;
revoke all on function private.sync_owner_role() from public, anon, authenticated;

-- Admin receives full day-to-day financial operations. Specialist roles remain scoped.
create or replace function public.review_withdrawal(
  p_withdrawal_id uuid, p_admin_id uuid, p_decision text, p_reason text default null
) returns text language plpgsql security definer set search_path = ''
as $$
declare v_role text; v_staff_status text; v_request public.withdrawal_requests%rowtype; v_new_status text;
begin
  if p_decision is null or p_decision not in ('approve', 'reject') then raise exception 'Decision must be approve or reject'; end if;
  if p_reason is not null and length(p_reason) > 500 then raise exception 'Review reason is too long'; end if;
  select role, staff_status into v_role, v_staff_status from public.profiles where id = p_admin_id;
  if v_role is null or v_staff_status <> 'active' or v_role not in ('admin', 'finance_admin', 'super_admin') then
    raise exception 'Administrator is not authorized to review withdrawals';
  end if;
  select * into v_request from public.withdrawal_requests where id = p_withdrawal_id for update;
  if not found then raise exception 'Withdrawal request not found'; end if;
  v_new_status := case when p_decision = 'approve' then 'approved' else 'rejected' end;
  if v_request.status = v_new_status then return v_new_status; end if;
  if v_request.status <> 'reserved' then raise exception 'Withdrawal is not awaiting review'; end if;
  update public.withdrawal_requests set status = v_new_status, reviewed_by = p_admin_id,
    reviewed_at = now(), review_reason = p_reason, updated_at = now() where id = p_withdrawal_id;
  insert into public.audit_events(actor_id, action, target_type, target_id, details)
  values (p_admin_id, 'withdrawal.' || p_decision, 'withdrawal', p_withdrawal_id::text,
    pg_catalog.jsonb_build_object('reason', p_reason, 'owner_id', v_request.owner_id));
  return v_new_status;
end;
$$;

create or replace function public.set_withdrawal_fee(
  p_currency_code text, p_fee_minor bigint, p_enabled boolean, p_admin_id uuid
) returns void language plpgsql security definer set search_path = ''
as $$
declare v_role text; v_staff_status text;
begin
  if p_currency_code is null or p_fee_minor is null or p_fee_minor < 0 or p_enabled is null or p_admin_id is null then
    raise exception 'Invalid withdrawal fee configuration';
  end if;
  select role, staff_status into v_role, v_staff_status from public.profiles where id = p_admin_id;
  if v_role is null or v_staff_status <> 'active' or v_role not in ('admin', 'finance_admin', 'super_admin') then
    raise exception 'Administrator is not authorized to configure withdrawal fees';
  end if;
  if not exists (select 1 from public.currencies where code = p_currency_code) then raise exception 'Unknown currency'; end if;
  insert into public.withdrawal_fee_settings(currency_code, fee_minor, enabled, updated_by, updated_at)
  values (p_currency_code, p_fee_minor, p_enabled, p_admin_id, now())
  on conflict (currency_code) do update set fee_minor = excluded.fee_minor, enabled = excluded.enabled,
    updated_by = excluded.updated_by, updated_at = now();
  insert into public.audit_events(actor_id, action, target_type, target_id, details)
  values (p_admin_id, 'withdrawal_fee.updated', 'currency', p_currency_code,
    pg_catalog.jsonb_build_object('fee_minor', p_fee_minor, 'enabled', p_enabled));
end;
$$;

create or replace function public.complete_withdrawal(
  p_withdrawal_id uuid, p_provider_reference text, p_payout_verified_at timestamptz, p_actor_id uuid default null
) returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  v_request public.withdrawal_requests%rowtype; v_actor_role text; v_actor_status text;
  v_wallet_ledger_id uuid; v_cash_ledger_id uuid; v_fee_ledger_id uuid; v_entry_id uuid;
  v_entry_status public.ledger_entry_status;
begin
  if p_provider_reference is null or length(p_provider_reference) < 3 or length(p_provider_reference) > 128
     or p_payout_verified_at is null or p_payout_verified_at > now() then
    raise exception 'A verified provider payout reference and timestamp are required';
  end if;
  if p_actor_id is not null then
    select role, staff_status into v_actor_role, v_actor_status from public.profiles where id = p_actor_id;
    if v_actor_role is null or v_actor_status <> 'active' or v_actor_role not in ('admin', 'finance_admin', 'super_admin') then
      raise exception 'Actor is not authorized to complete a withdrawal';
    end if;
  end if;
  select * into v_request from public.withdrawal_requests where id = p_withdrawal_id for update;
  if not found then raise exception 'Withdrawal request not found'; end if;
  if v_request.status = 'paid' then
    if v_request.provider_reference = p_provider_reference then
      select id into v_entry_id from public.journal_entries where idempotency_key = 'withdrawal-paid:' || p_withdrawal_id::text;
      if v_entry_id is null then raise exception 'Paid withdrawal is missing its journal entry'; end if;
      return v_entry_id;
    end if;
    raise exception 'Withdrawal is already paid with a different provider reference';
  end if;
  if v_request.status not in ('approved', 'processing') then raise exception 'Withdrawal must be approved before payout completion'; end if;
  select id into v_wallet_ledger_id from public.ledger_accounts
  where wallet_account_id = v_request.wallet_account_id and currency_code = v_request.currency_code and account_type = 'liability';
  select id into v_cash_ledger_id from public.ledger_accounts
  where account_code = 'ASSET:SETTLEMENT:' || v_request.currency_code and currency_code = v_request.currency_code and account_type = 'asset';
  select id into v_fee_ledger_id from public.ledger_accounts
  where account_code = 'INCOME:WITHDRAWAL_FEE:' || v_request.currency_code and currency_code = v_request.currency_code and account_type = 'income';
  if v_wallet_ledger_id is null or v_cash_ledger_id is null or v_fee_ledger_id is null then raise exception 'Required wallet or system ledger account is missing'; end if;
  insert into public.journal_entries(idempotency_key, event_type, external_reference, status, description, initiated_by)
  values ('withdrawal-paid:' || p_withdrawal_id::text, 'withdrawal_paid', p_provider_reference, 'draft', 'Verified withdrawal payout', p_actor_id)
  on conflict (idempotency_key) do nothing;
  select id, status into v_entry_id, v_entry_status from public.journal_entries
  where idempotency_key = 'withdrawal-paid:' || p_withdrawal_id::text for update;
  if v_entry_status = 'draft' then
    insert into public.journal_lines(entry_id, ledger_account_id, currency_code, debit_minor, credit_minor)
    values (v_entry_id, v_wallet_ledger_id, v_request.currency_code, v_request.amount_minor + v_request.fee_minor, 0),
      (v_entry_id, v_cash_ledger_id, v_request.currency_code, 0, v_request.amount_minor);
    if v_request.fee_minor > 0 then
      insert into public.journal_lines(entry_id, ledger_account_id, currency_code, debit_minor, credit_minor)
      values (v_entry_id, v_fee_ledger_id, v_request.currency_code, 0, v_request.fee_minor);
    end if;
    update public.journal_entries set status = 'posted' where id = v_entry_id;
  elsif v_entry_status <> 'posted' then raise exception 'Withdrawal journal entry is in an invalid state'; end if;
  update public.withdrawal_requests set status = 'paid', provider_reference = p_provider_reference,
    payout_verified_at = p_payout_verified_at, paid_at = now(), updated_at = now() where id = p_withdrawal_id;
  insert into public.audit_events(actor_id, action, target_type, target_id, details)
  values (p_actor_id, 'withdrawal.paid', 'withdrawal', p_withdrawal_id::text,
    pg_catalog.jsonb_build_object('provider_reference', p_provider_reference, 'journal_entry_id', v_entry_id));
  return v_entry_id;
end;
$$;
