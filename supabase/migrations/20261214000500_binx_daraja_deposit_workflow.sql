-- M-Pesa STK deposit intent and verified-credit workflow.
-- The callback is only a notification. A server-side STK Query and exact
-- correlation/amount/phone checks are required before any ledger credit.

alter table public.deposit_intents
  add column phone_number text,
  add column merchant_request_id text,
  add column checkout_request_id text unique,
  add column callback_received_at timestamptz,
  add column provider_result_code text,
  add column failure_reason text;

alter table public.deposit_intents
  drop constraint if exists deposit_intents_status_check;
alter table public.deposit_intents
  add constraint deposit_intents_status_check
  check (status in ('pending','initiating','submitted','confirmed','failed','expired','reconciled'));

create or replace function public.create_deposit_intent(
  p_owner_id uuid,
  p_amount_minor bigint,
  p_phone_number text,
  p_idempotency_key text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_existing public.deposit_intents%rowtype;
  v_id uuid;
  v_digit_index integer;
begin
  if p_owner_id is null then
    raise exception 'Invalid deposit owner';
  end if;
  if p_amount_minor is null or p_amount_minor < 100
     or p_amount_minor > 15000000 or pg_catalog.mod(p_amount_minor, 100) <> 0 then
    raise exception 'Invalid KES deposit amount';
  end if;
  if p_phone_number is null or pg_catalog.length(p_phone_number) <> 12
     or pg_catalog.left(p_phone_number, 3) <> '254'
     or pg_catalog.substr(p_phone_number, 4, 1) not in ('7','1') then
    raise exception 'Invalid KES deposit phone number';
  end if;
  for v_digit_index in 5..12 loop
    if pg_catalog.substr(p_phone_number, v_digit_index, 1) < '0'
       or pg_catalog.substr(p_phone_number, v_digit_index, 1) > '9' then
      raise exception 'Invalid KES deposit phone number';
    end if;
  end loop;
  if p_idempotency_key is null or pg_catalog.length(p_idempotency_key) < 8
     or pg_catalog.length(p_idempotency_key) > 128 then
    raise exception 'Invalid deposit idempotency key';
  end if;
  if not exists (select 1 from public.profiles where id = p_owner_id) then
    raise exception 'Customer profile does not exist';
  end if;
  if not exists (select 1 from public.currencies where code = 'KES' and enabled) then
    raise exception 'KES deposits are not enabled';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_idempotency_key, 0));
  select * into v_existing from public.deposit_intents where idempotency_key = p_idempotency_key;
  if found then
    if v_existing.owner_id <> p_owner_id
       or v_existing.requested_amount_minor <> p_amount_minor
       or v_existing.phone_number <> p_phone_number then
      raise exception 'Idempotency key was already used for a different deposit';
    end if;
    return v_existing.id;
  end if;

  insert into public.deposit_intents(
    owner_id, requested_amount_minor, requested_currency, credit_currency,
    quote_rate, quote_source, quote_observed_at, quote_expires_at,
    status, idempotency_key, phone_number
  )
  values (
    p_owner_id, p_amount_minor, 'KES', 'KES',
    1, 'identity', now(), now() + interval '10 minutes',
    'pending', p_idempotency_key, p_phone_number
  )
  returning id into v_id;

  insert into public.audit_events(actor_id, action, target_type, target_id, details)
  values (
    p_owner_id, 'deposit.intent_created', 'deposit', v_id::text,
    pg_catalog.jsonb_build_object('currency', 'KES', 'amount_minor', p_amount_minor)
  );
  return v_id;
end;
$$;

create or replace function public.claim_deposit_intent(p_deposit_intent_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare v_count integer;
begin
  update public.deposit_intents
  set status = 'expired'
  where id = p_deposit_intent_id
    and status = 'pending'
    and quote_expires_at <= now();

  update public.deposit_intents
  set status = 'initiating'
  where id = p_deposit_intent_id
    and status = 'pending'
    and quote_expires_at > now();
  get diagnostics v_count = row_count;
  return v_count = 1;
end;
$$;

create or replace function public.attach_stk_push_result(
  p_deposit_intent_id uuid,
  p_merchant_request_id text,
  p_checkout_request_id text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare v_intent public.deposit_intents%rowtype;
begin
  if p_merchant_request_id is null or p_checkout_request_id is null then
    raise exception 'Daraja request identifiers are required';
  end if;
  select * into v_intent from public.deposit_intents where id = p_deposit_intent_id for update;
  if not found then raise exception 'Deposit intent not found'; end if;

  if v_intent.status = 'submitted'
     and v_intent.merchant_request_id = p_merchant_request_id
     and v_intent.checkout_request_id = p_checkout_request_id then
    return;
  end if;
  if v_intent.status <> 'initiating' then raise exception 'Deposit intent is not initiating'; end if;

  update public.deposit_intents
  set status = 'submitted',
      merchant_request_id = p_merchant_request_id,
      checkout_request_id = p_checkout_request_id
  where id = p_deposit_intent_id;
end;
$$;

create or replace function public.fail_deposit_intent(
  p_deposit_intent_id uuid,
  p_reason text,
  p_result_code text default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare v_count integer;
begin
  update public.deposit_intents
  set status = 'failed',
      failure_reason = pg_catalog.left(coalesce(p_reason, 'Payment failed'), 500),
      provider_result_code = p_result_code,
      callback_received_at = coalesce(callback_received_at, now())
  where id = p_deposit_intent_id
    and status in ('pending','initiating','submitted');
  get diagnostics v_count = row_count;
  return v_count = 1;
end;
$$;

create or replace function public.record_verified_deposit(
  p_checkout_request_id text,
  p_merchant_request_id text,
  p_amount_minor bigint,
  p_phone_number text,
  p_receipt_number text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_intent public.deposit_intents%rowtype;
  v_wallet_id uuid;
  v_wallet_ledger_id uuid;
  v_cash_ledger_id uuid;
  v_event_id uuid;
  v_entry_id uuid;
begin
  select * into v_intent
  from public.deposit_intents
  where checkout_request_id = p_checkout_request_id
  for update;
  if not found then raise exception 'Unknown Daraja CheckoutRequestID'; end if;

  if v_intent.status = 'reconciled' then
    select journal_entry_id into v_entry_id
    from public.payment_events
    where provider = 'daraja' and provider_event_id = p_checkout_request_id;
    if v_entry_id is null then raise exception 'Reconciled deposit is missing its journal entry'; end if;
    return v_entry_id;
  end if;
  if v_intent.status <> 'submitted' then raise exception 'Deposit is not awaiting provider confirmation'; end if;
  if p_merchant_request_id is null or p_merchant_request_id <> v_intent.merchant_request_id
     or p_amount_minor is null or p_amount_minor <> v_intent.requested_amount_minor
     or p_phone_number is null or p_phone_number <> v_intent.phone_number
     or p_receipt_number is null or length(p_receipt_number) < 6 or length(p_receipt_number) > 24 then
    raise exception 'Daraja callback does not match the stored deposit intent';
  end if;

  insert into public.payment_events(
    provider, provider_event_id, merchant_request_id, checkout_request_id,
    account_reference, amount_minor, currency_code, provider_status,
    verified_at, raw_payload
  )
  values (
    'daraja', p_checkout_request_id, p_merchant_request_id, p_checkout_request_id,
    v_intent.id::text, p_amount_minor, 'KES', 'verified',
    now(), pg_catalog.jsonb_build_object('receipt_number', p_receipt_number, 'result_code', '0')
  )
  on conflict (provider, provider_event_id) do nothing;

  select id into v_event_id
  from public.payment_events
  where provider = 'daraja' and provider_event_id = p_checkout_request_id
  for update;

  if exists (
    select 1 from public.payment_events
    where id = v_event_id
      and (amount_minor <> p_amount_minor or currency_code <> 'KES'
        or merchant_request_id is distinct from p_merchant_request_id or provider_status <> 'verified')
  ) then
    raise exception 'Existing payment event does not match the verified deposit';
  end if;

  if exists (select 1 from public.payment_events where id = v_event_id and processed_at is not null) then
    select journal_entry_id into v_entry_id from public.payment_events where id = v_event_id;
    if v_entry_id is null then raise exception 'Processed payment event is missing its journal entry'; end if;
    return v_entry_id;
  end if;

  v_wallet_id := public.open_wallet_account(v_intent.owner_id, 'KES');

  select id into v_wallet_ledger_id
  from public.ledger_accounts
  where wallet_account_id = v_wallet_id and currency_code = 'KES' and account_type = 'liability';

  select id into v_cash_ledger_id
  from public.ledger_accounts
  where account_code = 'ASSET:SETTLEMENT:KES' and currency_code = 'KES' and account_type = 'asset';

  if v_wallet_ledger_id is null or v_cash_ledger_id is null then
    raise exception 'KES wallet or settlement ledger account is missing';
  end if;

  insert into public.journal_entries(
    idempotency_key, event_type, external_reference, status, description, initiated_by
  )
  values (
    'deposit-paid:' || v_intent.id::text,
    'deposit_paid',
    p_receipt_number,
    'draft',
    'Provider-verified M-Pesa deposit',
    v_intent.owner_id
  )
  returning id into v_entry_id;

  insert into public.journal_lines(entry_id, ledger_account_id, currency_code, debit_minor, credit_minor)
  values
    (v_entry_id, v_cash_ledger_id, 'KES', p_amount_minor, 0),
    (v_entry_id, v_wallet_ledger_id, 'KES', 0, p_amount_minor);

  update public.journal_entries set status = 'posted' where id = v_entry_id;

  update public.payment_events
  set processed_at = now(), journal_entry_id = v_entry_id
  where id = v_event_id;

  update public.deposit_intents
  set status = 'reconciled',
      provider_reference = p_receipt_number,
      provider_result_code = '0',
      callback_received_at = coalesce(callback_received_at, now())
  where id = v_intent.id;

  insert into public.audit_events(actor_id, action, target_type, target_id, details)
  values (
    v_intent.owner_id, 'deposit.reconciled', 'deposit', v_intent.id::text,
    pg_catalog.jsonb_build_object('receipt_number', p_receipt_number, 'journal_entry_id', v_entry_id)
  );

  return v_entry_id;
end;
$$;

revoke all on function public.create_deposit_intent(uuid, bigint, text, text) from public, anon, authenticated;
revoke all on function public.claim_deposit_intent(uuid) from public, anon, authenticated;
revoke all on function public.attach_stk_push_result(uuid, text, text) from public, anon, authenticated;
revoke all on function public.fail_deposit_intent(uuid, text, text) from public, anon, authenticated;
revoke all on function public.record_verified_deposit(text, text, bigint, text, text) from public, anon, authenticated;

grant execute on function public.create_deposit_intent(uuid, bigint, text, text) to service_role;
grant execute on function public.claim_deposit_intent(uuid) to service_role;
grant execute on function public.attach_stk_push_result(uuid, text, text) to service_role;
grant execute on function public.fail_deposit_intent(uuid, text, text) to service_role;
grant execute on function public.record_verified_deposit(text, text, bigint, text, text) to service_role;

     or p_idempotency_key is null or length(p_idempotency_key) < 8 or length(p_idempotency_key) > 128 then
    raise exception 'Invalid KES deposit request';
  end if;
  if not exists (select 1 from public.profiles where id = p_owner_id) then
    raise exception 'Customer profile does not exist';
  end if;
  if not exists (select 1 from public.currencies where code = 'KES' and enabled) then
    raise exception 'KES deposits are not enabled';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_idempotency_key, 0));
  select * into v_existing from public.deposit_intents where idempotency_key = p_idempotency_key;
  if found then
    if v_existing.owner_id <> p_owner_id
       or v_existing.requested_amount_minor <> p_amount_minor
       or v_existing.phone_number <> p_phone_number then
      raise exception 'Idempotency key was already used for a different deposit';
    end if;
    return v_existing.id;
  end if;

  insert into public.deposit_intents(
    owner_id, requested_amount_minor, requested_currency, credit_currency,
    quote_rate, quote_source, quote_observed_at, quote_expires_at,
    status, idempotency_key, phone_number
  )
  values (
    p_owner_id, p_amount_minor, 'KES', 'KES',
    1, 'identity', now(), now() + interval '10 minutes',
    'pending', p_idempotency_key, p_phone_number
  )
  returning id into v_id;

  insert into public.audit_events(actor_id, action, target_type, target_id, details)
  values (
    p_owner_id, 'deposit.intent_created', 'deposit', v_id::text,
    pg_catalog.jsonb_build_object('currency', 'KES', 'amount_minor', p_amount_minor)
  );
  return v_id;
end;
$$;

create or replace function public.claim_deposit_intent(p_deposit_intent_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare v_count integer;
begin
  update public.deposit_intents
  set status = 'initiating'
  where id = p_deposit_intent_id
    and status = 'pending'
    and quote_expires_at > now();
  get diagnostics v_count = row_count;
  return v_count = 1;
end;
$$;

create or replace function public.attach_stk_push_result(
  p_deposit_intent_id uuid,
  p_merchant_request_id text,
  p_checkout_request_id text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare v_intent public.deposit_intents%rowtype;
begin
  if p_merchant_request_id is null or p_checkout_request_id is null then
    raise exception 'Daraja request identifiers are required';
  end if;
  select * into v_intent from public.deposit_intents where id = p_deposit_intent_id for update;
  if not found then raise exception 'Deposit intent not found'; end if;

  if v_intent.status = 'submitted'
     and v_intent.merchant_request_id = p_merchant_request_id
     and v_intent.checkout_request_id = p_checkout_request_id then
    return;
  end if;
  if v_intent.status <> 'initiating' then raise exception 'Deposit intent is not initiating'; end if;

  update public.deposit_intents
  set status = 'submitted',
      merchant_request_id = p_merchant_request_id,
      checkout_request_id = p_checkout_request_id
  where id = p_deposit_intent_id;
end;
$$;

create or replace function public.fail_deposit_intent(
  p_deposit_intent_id uuid,
  p_reason text,
  p_result_code text default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare v_count integer;
begin
  update public.deposit_intents
  set status = 'failed',
      failure_reason = pg_catalog.left(coalesce(p_reason, 'Payment failed'), 500),
      provider_result_code = p_result_code,
      callback_received_at = coalesce(callback_received_at, now())
  where id = p_deposit_intent_id
    and status in ('pending','initiating','submitted');
  get diagnostics v_count = row_count;
  return v_count = 1;
end;
$$;

create or replace function public.record_verified_deposit(
  p_checkout_request_id text,
  p_merchant_request_id text,
  p_amount_minor bigint,
  p_phone_number text,
  p_receipt_number text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_intent public.deposit_intents%rowtype;
  v_wallet_id uuid;
  v_wallet_ledger_id uuid;
  v_cash_ledger_id uuid;
  v_event_id uuid;
  v_entry_id uuid;
begin
  select * into v_intent
  from public.deposit_intents
  where checkout_request_id = p_checkout_request_id
  for update;
  if not found then raise exception 'Unknown Daraja CheckoutRequestID'; end if;

  if v_intent.status = 'reconciled' then
    select journal_entry_id into v_entry_id
    from public.payment_events
    where provider = 'daraja' and provider_event_id = p_checkout_request_id;
    if v_entry_id is null then raise exception 'Reconciled deposit is missing its journal entry'; end if;
    return v_entry_id;
  end if;
  if v_intent.status <> 'submitted' then raise exception 'Deposit is not awaiting provider confirmation'; end if;
  if p_merchant_request_id <> v_intent.merchant_request_id
     or p_amount_minor <> v_intent.requested_amount_minor
     or p_phone_number <> v_intent.phone_number
     or p_receipt_number is null or length(p_receipt_number) < 6 or length(p_receipt_number) > 24 then
    raise exception 'Daraja callback does not match the stored deposit intent';
  end if;

  insert into public.payment_events(
    provider, provider_event_id, merchant_request_id, checkout_request_id,
    account_reference, amount_minor, currency_code, provider_status,
    verified_at, raw_payload
  )
  values (
    'daraja', p_checkout_request_id, p_merchant_request_id, p_checkout_request_id,
    v_intent.id::text, p_amount_minor, 'KES', 'verified',
    now(), pg_catalog.jsonb_build_object('receipt_number', p_receipt_number, 'result_code', '0')
  )
  on conflict (provider, provider_event_id) do nothing;

  select id into v_event_id
  from public.payment_events
  where provider = 'daraja' and provider_event_id = p_checkout_request_id
  for update;

  if exists (select 1 from public.payment_events where id = v_event_id and processed_at is not null) then
    select journal_entry_id into v_entry_id from public.payment_events where id = v_event_id;
    if v_entry_id is null then raise exception 'Processed payment event is missing its journal entry'; end if;
    return v_entry_id;
  end if;

  v_wallet_id := public.open_wallet_account(v_intent.owner_id, 'KES');

  select id into v_wallet_ledger_id
  from public.ledger_accounts
  where wallet_account_id = v_wallet_id and currency_code = 'KES' and account_type = 'liability';

  select id into v_cash_ledger_id
  from public.ledger_accounts
  where account_code = 'ASSET:SETTLEMENT:KES' and currency_code = 'KES' and account_type = 'asset';

  if v_wallet_ledger_id is null or v_cash_ledger_id is null then
    raise exception 'KES wallet or settlement ledger account is missing';
  end if;

  insert into public.journal_entries(
    idempotency_key, event_type, external_reference, status, description, initiated_by
  )
  values (
    'deposit-paid:' || v_intent.id::text,
    'deposit_paid',
    p_receipt_number,
    'draft',
    'Provider-verified M-Pesa deposit',
    v_intent.owner_id
  )
  returning id into v_entry_id;

  insert into public.journal_lines(entry_id, ledger_account_id, currency_code, debit_minor, credit_minor)
  values
    (v_entry_id, v_cash_ledger_id, 'KES', p_amount_minor, 0),
    (v_entry_id, v_wallet_ledger_id, 'KES', 0, p_amount_minor);

  update public.journal_entries set status = 'posted' where id = v_entry_id;

  update public.payment_events
  set processed_at = now(), journal_entry_id = v_entry_id
  where id = v_event_id;

  update public.deposit_intents
  set status = 'reconciled',
      provider_reference = p_receipt_number,
      provider_result_code = '0',
      callback_received_at = coalesce(callback_received_at, now())
  where id = v_intent.id;

  insert into public.audit_events(actor_id, action, target_type, target_id, details)
  values (
    v_intent.owner_id, 'deposit.reconciled', 'deposit', v_intent.id::text,
    pg_catalog.jsonb_build_object('receipt_number', p_receipt_number, 'journal_entry_id', v_entry_id)
  );

  return v_entry_id;
end;
$$;

revoke all on function public.create_deposit_intent(uuid, bigint, text, text) from public, anon, authenticated;
revoke all on function public.claim_deposit_intent(uuid) from public, anon, authenticated;
revoke all on function public.attach_stk_push_result(uuid, text, text) from public, anon, authenticated;
revoke all on function public.fail_deposit_intent(uuid, text, text) from public, anon, authenticated;
revoke all on function public.record_verified_deposit(text, text, bigint, text, text) from public, anon, authenticated;

grant execute on function public.create_deposit_intent(uuid, bigint, text, text) to service_role;
grant execute on function public.claim_deposit_intent(uuid) to service_role;
grant execute on function public.attach_stk_push_result(uuid, text, text) to service_role;
grant execute on function public.fail_deposit_intent(uuid, text, text) to service_role;
grant execute on function public.record_verified_deposit(text, text, bigint, text, text) to service_role;
