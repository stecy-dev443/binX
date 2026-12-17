-- Transactional email delivery outbox for provider-verified BinX events.
create table if not exists public.email_delivery_events (
  id uuid primary key default gen_random_uuid(),
  event_key text not null unique,
  owner_id uuid not null references auth.users(id) on delete restrict,
  recipient_email text not null,
  event_type text not null check (event_type in ('deposit.confirmed')),
  status text not null default 'sending' check (status in ('sending','sent','failed')),
  attempts integer not null default 1 check (attempts > 0),
  locked_at timestamptz not null default now(),
  sent_at timestamptz,
  provider_message_id text,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists email_delivery_events_retry_idx on public.email_delivery_events(status, locked_at) where status <> 'sent';
alter table public.email_delivery_events enable row level security;
revoke all on table public.email_delivery_events from public, anon, authenticated;
grant all on table public.email_delivery_events to service_role;

create or replace function public.claim_email_delivery(p_event_key text,p_owner_id uuid,p_recipient_email text,p_event_type text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_claimed integer;
begin
  if p_event_key is null or length(p_event_key)>200 or p_owner_id is null
    or p_recipient_email is null or length(p_recipient_email)>320
    or p_event_type <> 'deposit.confirmed' then raise exception 'Invalid email delivery claim'; end if;
  insert into public.email_delivery_events(event_key,owner_id,recipient_email,event_type,status,attempts,locked_at)
  values(p_event_key,p_owner_id,p_recipient_email,p_event_type,'sending',1,now())
  on conflict(event_key) do update set status='sending',attempts=public.email_delivery_events.attempts+1,
    locked_at=now(),updated_at=now(),last_error=null
  where public.email_delivery_events.status='failed'
    or (public.email_delivery_events.status='sending' and public.email_delivery_events.locked_at<now()-interval '5 minutes');
  get diagnostics v_claimed=row_count;
  return v_claimed=1;
end; $$;

create or replace function public.finish_email_delivery(p_event_key text,p_sent boolean,p_provider_message_id text default null,p_error text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.email_delivery_events set status=case when p_sent then 'sent' else 'failed' end,
    sent_at=case when p_sent then now() else null end,
    provider_message_id=case when p_sent then p_provider_message_id else null end,
    last_error=case when p_sent then null else left(coalesce(p_error,'Email provider failed'),500) end,
    updated_at=now()
  where event_key=p_event_key and status='sending';
  if not found then raise exception 'Email delivery claim not found or no longer active'; end if;
end; $$;

revoke all on function public.claim_email_delivery(text,uuid,text,text) from public,anon,authenticated;
revoke all on function public.finish_email_delivery(text,boolean,text,text) from public,anon,authenticated;
grant execute on function public.claim_email_delivery(text,uuid,text,text) to service_role;
grant execute on function public.finish_email_delivery(text,boolean,text,text) to service_role;
