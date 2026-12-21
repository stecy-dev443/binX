-- Safely recover a delayed, provider-confirmed callback after an ambiguous legacy initiation failure.
-- No deposit is credited unless the authenticated callback is correlated and STK Query confirms success.

create or replace function public.fail_deposit_intent(
  p_deposit_intent_id uuid,
  p_reason text,
  p_result_code text default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_count integer;
begin
  update public.deposit_intents
  set status = 'failed',
      failure_reason = pg_catalog.left(coalesce(p_reason, 'Payment failed'), 500),
      provider_result_code = p_result_code
  where id = p_deposit_intent_id
    and (
      status in ('pending','initiating','submitted')
      or (
        status = 'failed'
        and provider_result_code is null
        and p_result_code is not null
        and failure_reason like 'STK Push initiation failed%'
      )
    );
  get diagnostics v_count = row_count;
  return v_count = 1;
end;
$function$;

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
as $function$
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

  if v_intent.status = 'failed' and (
    v_intent.provider_result_code is not null
    or coalesce(v_intent.failure_reason, '') not like 'STK Push initiation failed%'
    or v_intent.callback_received_at is null
  ) then
    raise exception 'Failed deposit is not eligible for verified callback recovery';
  end if;
  if v_intent.status not in ('submitted','failed') then
    raise exception 'Deposit is not awaiting provider confirmation';
  end if;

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
      failure_reason = null,
      callback_received_at = coalesce(callback_received_at, now())
  where id = v_intent.id;

  insert into public.audit_events(actor_id, action, target_type, target_id, details)
  values (
    v_intent.owner_id, 'deposit.reconciled', 'deposit', v_intent.id::text,
    pg_catalog.jsonb_build_object('receipt_number', p_receipt_number, 'journal_entry_id', v_entry_id)
  );

  return v_entry_id;
end;
$function$;
