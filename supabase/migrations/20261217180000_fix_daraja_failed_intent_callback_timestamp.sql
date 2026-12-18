-- A failed initiation is not a provider callback. Keep callback_received_at
-- reserved for actual Daraja callback receipt / verified reconciliation.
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
      provider_result_code = p_result_code
  where id = p_deposit_intent_id
    and status in ('pending','initiating','submitted');
  get diagnostics v_count = row_count;
  return v_count = 1;
end;
$$;
