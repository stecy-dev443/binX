-- Secure, bounded admin queue read model. Service-role access only.
create or replace function public.get_withdrawal_queue(p_limit integer default 100)
returns table (
  id uuid,
  owner_id uuid,
  customer_display_name text,
  currency_code text,
  minor_unit smallint,
  amount_minor text,
  fee_minor text,
  status text,
  created_at timestamptz,
  review_reason text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    wr.id,
    wr.owner_id,
    p.display_name,
    wr.currency_code,
    c.minor_unit,
    wr.amount_minor::text,
    wr.fee_minor::text,
    wr.status,
    wr.created_at,
    wr.review_reason
  from public.withdrawal_requests wr
  join public.profiles p on p.id = wr.owner_id
  join public.currencies c on c.code = wr.currency_code
  where wr.status in ('reserved', 'approved', 'processing')
  order by wr.created_at asc
  limit greatest(1, least(coalesce(p_limit, 100), 100));
$$;

revoke all on function public.get_withdrawal_queue(integer) from public, anon, authenticated;
grant execute on function public.get_withdrawal_queue(integer) to service_role;
