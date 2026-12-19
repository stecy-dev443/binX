-- Privileged RPCs are invoked only by authenticated server routes using the service role.
-- Browser clients cannot pass another user's ID as a fake reviewer/actor.
revoke all on function public.review_withdrawal(uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function public.review_withdrawal(uuid, uuid, text, text) to service_role;

revoke all on function public.set_withdrawal_fee(text, bigint, boolean, uuid) from public, anon, authenticated;
grant execute on function public.set_withdrawal_fee(text, bigint, boolean, uuid) to service_role;

revoke all on function public.complete_withdrawal(uuid, text, timestamptz, uuid) from public, anon, authenticated;
grant execute on function public.complete_withdrawal(uuid, text, timestamptz, uuid) to service_role;

revoke all on function public.get_withdrawal_queue(integer) from public, anon, authenticated;
grant execute on function public.get_withdrawal_queue(integer) to service_role;
