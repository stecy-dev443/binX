-- Permit authorised staff to cancel a withdrawal before payout execution.
create or replace function public.review_withdrawal(
  p_withdrawal_id uuid, p_admin_id uuid, p_decision text, p_reason text default null
) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_role text;
  v_staff_status text;
  v_request public.withdrawal_requests%rowtype;
  v_new_status text;
begin
  if p_decision is null or p_decision not in ('approve','reject','cancel') then
    raise exception 'Decision must be approve, reject or cancel';
  end if;
  if p_reason is not null and length(p_reason) > 500 then raise exception 'Review reason is too long'; end if;
  select role, staff_status into v_role, v_staff_status from public.profiles where id = p_admin_id;
  if v_role is null or v_staff_status <> 'active' or v_role not in ('admin','finance_admin','super_admin') then
    raise exception 'Administrator is not authorized to review withdrawals';
  end if;
  select * into v_request from public.withdrawal_requests where id = p_withdrawal_id for update;
  if not found then raise exception 'Withdrawal request not found'; end if;
  if p_decision = 'cancel' then
    if v_request.status not in ('reserved','approved') or v_request.provider_reference is not null then
      raise exception 'Only withdrawals not yet sent for payout can be cancelled';
    end if;
    v_new_status := 'cancelled';
  else
    v_new_status := case when p_decision = 'approve' then 'approved' else 'rejected' end;
    if v_request.status <> 'reserved' then raise exception 'Withdrawal is not awaiting review'; end if;
  end if;
  if v_request.status = v_new_status then return v_new_status; end if;
  update public.withdrawal_requests
  set status = v_new_status, reviewed_by = p_admin_id, reviewed_at = now(),
      review_reason = p_reason, updated_at = now()
  where id = p_withdrawal_id;
  insert into public.audit_events(actor_id, action, target_type, target_id, details)
  values (p_admin_id, 'withdrawal.' || p_decision, 'withdrawal', p_withdrawal_id::text,
    pg_catalog.jsonb_build_object('reason', p_reason, 'owner_id', v_request.owner_id));
  return v_new_status;
end;
$$;
revoke all on function public.review_withdrawal(uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function public.review_withdrawal(uuid, uuid, text, text) to service_role;
