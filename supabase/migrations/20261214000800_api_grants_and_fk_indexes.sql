-- BinX database API grants and foreign-key indexes.
-- Server-side service_role is the only role with direct write access.
-- Browser roles receive only the SELECT privileges protected by existing RLS policies.

grant usage on schema public to anon, authenticated, service_role;

revoke all on all tables in schema public from public, anon, authenticated;

grant select on public.currencies,
  public.exchange_rate_snapshots,
  public.profiles,
  public.wallet_accounts,
  public.deposit_intents,
  public.withdrawal_requests
to authenticated;

grant select, insert, update, delete on all tables in schema public to service_role;

-- Preserve the server-role grant for future public tables created by migrations
-- executed by the database owner.
alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;

-- Cover foreign keys and common owner/status joins identified by Supabase's
-- database linter. Existing primary/unique indexes are intentionally retained.
create index if not exists audit_events_actor_id_idx
  on public.audit_events(actor_id);

create index if not exists deposit_intents_credit_currency_idx
  on public.deposit_intents(credit_currency);
create index if not exists deposit_intents_owner_id_idx
  on public.deposit_intents(owner_id);
create index if not exists deposit_intents_requested_currency_idx
  on public.deposit_intents(requested_currency);

create index if not exists exchange_rate_snapshots_base_currency_idx
  on public.exchange_rate_snapshots(base_currency);
create index if not exists exchange_rate_snapshots_quote_currency_idx
  on public.exchange_rate_snapshots(quote_currency);

create index if not exists journal_entries_initiated_by_idx
  on public.journal_entries(initiated_by);

create index if not exists journal_lines_currency_code_idx
  on public.journal_lines(currency_code);

create index if not exists ledger_accounts_currency_code_idx
  on public.ledger_accounts(currency_code);

create index if not exists payment_events_currency_code_idx
  on public.payment_events(currency_code);
create index if not exists payment_events_journal_entry_id_idx
  on public.payment_events(journal_entry_id);

create index if not exists wallet_accounts_currency_code_idx
  on public.wallet_accounts(currency_code);

create index if not exists withdrawal_fee_settings_updated_by_idx
  on public.withdrawal_fee_settings(updated_by);

create index if not exists withdrawal_requests_currency_code_idx
  on public.withdrawal_requests(currency_code);
create index if not exists withdrawal_requests_owner_id_idx
  on public.withdrawal_requests(owner_id);
create index if not exists withdrawal_requests_reviewed_by_idx
  on public.withdrawal_requests(reviewed_by);
create index if not exists withdrawal_requests_wallet_currency_idx
  on public.withdrawal_requests(wallet_account_id, currency_code);
