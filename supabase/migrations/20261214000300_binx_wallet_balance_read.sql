-- Server-only wallet balance read model.
-- Values are returned as decimal text to avoid JSON/int8 precision loss.

create or replace function public.get_wallet_balances(p_owner_id uuid)
returns table (
  wallet_account_id uuid,
  currency_code text,
  currency_name text,
  minor_unit smallint,
  status public.wallet_account_status,
  posted_balance_minor text,
  reserved_minor text,
  available_minor text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    wa.id,
    wa.currency_code,
    c.name,
    c.minor_unit,
    wa.status,
    coalesce(balance.posted_balance, 0)::text,
    coalesce(reservations.reserved_balance, 0)::text,
    (coalesce(balance.posted_balance, 0) - coalesce(reservations.reserved_balance, 0))::text
  from public.wallet_accounts wa
  join public.currencies c on c.code = wa.currency_code
  left join lateral (
    select sum(jl.credit_minor - jl.debit_minor) as posted_balance
    from public.ledger_accounts la
    join public.journal_lines jl on jl.ledger_account_id = la.id
    join public.journal_entries je on je.id = jl.entry_id
    where la.wallet_account_id = wa.id
      and jl.currency_code = wa.currency_code
      and je.status = 'posted'
  ) balance on true
  left join lateral (
    select sum(wr.amount_minor + wr.fee_minor) as reserved_balance
    from public.withdrawal_requests wr
    where wr.wallet_account_id = wa.id
      and wr.status in ('reserved', 'approved', 'processing')
  ) reservations on true
  where wa.owner_id = p_owner_id
  order by wa.currency_code;
$$;

revoke all on function public.get_wallet_balances(uuid) from public, anon, authenticated;
grant execute on function public.get_wallet_balances(uuid) to service_role;
