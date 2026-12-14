create extension if not exists pgtap with schema extensions;
select plan(1);

do $$
declare
  v_customer uuid := '11111111-1111-4111-8111-111111111111';
  v_admin uuid := '22222222-2222-4222-8222-222222222222';
  v_deposit_id uuid;
  v_wallet_id uuid;
  v_entry_id uuid;
  v_duplicate_entry_id uuid;
  v_withdrawal_id uuid;
  v_duplicate_withdrawal_id uuid;
  v_balance record;
begin
  insert into auth.users(
    id, instance_id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
  ) values
    (v_customer, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'customer@binx.test', 'test-hash', now(),
     '{"provider":"email","providers":["email"]}'::jsonb,
     '{"display_name":"BinX Test Customer"}'::jsonb, now(), now()),
    (v_admin, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'admin@binx.test', 'test-hash', now(),
     '{"provider":"email","providers":["email"]}'::jsonb,
     '{"display_name":"BinX Test Admin"}'::jsonb, now(), now());

  update public.profiles set role = 'finance_admin' where id = v_admin;

  v_deposit_id := public.create_deposit_intent(
    v_customer, 10000, '254712345678', 'deposit-test-key-0001'
  );
  if not public.claim_deposit_intent(v_deposit_id) then
    raise exception 'First deposit claim should succeed';
  end if;
  if public.claim_deposit_intent(v_deposit_id) then
    raise exception 'Duplicate deposit claim must not create a second STK request';
  end if;

  perform public.attach_stk_push_result(v_deposit_id, 'MERCHANT-TEST-001', 'CHECKOUT-TEST-0001');
  v_entry_id := public.record_verified_deposit(
    'CHECKOUT-TEST-0001', 'MERCHANT-TEST-001', 10000, '254712345678', 'QAB1234567'
  );
  v_duplicate_entry_id := public.record_verified_deposit(
    'CHECKOUT-TEST-0001', 'MERCHANT-TEST-001', 10000, '254712345678', 'QAB1234567'
  );
  if v_entry_id <> v_duplicate_entry_id then
    raise exception 'Duplicate verified deposit must return the original journal entry';
  end if;

  select wallet_account_id into v_wallet_id
  from public.get_wallet_balances(v_customer)
  where currency_code = 'KES';
  if v_wallet_id is null then raise exception 'Deposit should open a KES wallet'; end if;

  select * into v_balance from public.get_wallet_balances(v_customer) where currency_code = 'KES';
  if v_balance.posted_balance_minor <> '10000' or v_balance.available_minor <> '10000' then
    raise exception 'Verified deposit balance mismatch: posted %, reserved %, available %',
      v_balance.posted_balance_minor, v_balance.reserved_minor, v_balance.available_minor;
  end if;

  perform public.set_withdrawal_fee('KES', 100, true, v_admin);
  v_withdrawal_id := public.reserve_mpesa_withdrawal(
    v_customer, v_wallet_id, 5000, 100, '254712345678', 'withdraw-test-key-0001'
  );
  v_duplicate_withdrawal_id := public.reserve_mpesa_withdrawal(
    v_customer, v_wallet_id, 5000, 100, '254712345678', 'withdraw-test-key-0001'
  );
  if v_withdrawal_id <> v_duplicate_withdrawal_id then
    raise exception 'Duplicate withdrawal request must return the original reservation';
  end if;

  select * into v_balance from public.get_wallet_balances(v_customer) where currency_code = 'KES';
  if v_balance.posted_balance_minor <> '10000'
     or v_balance.reserved_minor <> '5100'
     or v_balance.available_minor <> '4900' then
    raise exception 'Withdrawal reservation should reduce available balance without changing ledger balance';
  end if;

  if public.review_withdrawal(v_withdrawal_id, v_admin, 'approve', 'Approved in test') <> 'approved' then
    raise exception 'Admin review should approve the reserved withdrawal';
  end if;

  v_entry_id := public.complete_withdrawal(
    v_withdrawal_id, 'B2C-TEST-0001', now(), v_admin
  );
  v_duplicate_entry_id := public.complete_withdrawal(
    v_withdrawal_id, 'B2C-TEST-0001', now(), v_admin
  );
  if v_entry_id <> v_duplicate_entry_id then
    raise exception 'Duplicate payout completion must return the original journal entry';
  end if;

  select * into v_balance from public.get_wallet_balances(v_customer) where currency_code = 'KES';
  if v_balance.posted_balance_minor <> '4900'
     or v_balance.reserved_minor <> '0'
     or v_balance.available_minor <> '4900' then
    raise exception 'Verified payout should debit wallet amount plus fee and release reservation';
  end if;

  if exists (
    select 1
    from public.journal_entries je
    join lateral (
      select jl.currency_code, sum(jl.debit_minor) as debits, sum(jl.credit_minor) as credits
      from public.journal_lines jl
      where jl.entry_id = je.id
      group by jl.currency_code
    ) totals on true
    where je.status = 'posted' and totals.debits <> totals.credits
  ) then
    raise exception 'Every posted journal entry must balance per currency';
  end if;
end;
$$;

select pass('KES deposit, idempotency, withdrawal reservation, admin review and payout ledger reconcile');
select * from finish();