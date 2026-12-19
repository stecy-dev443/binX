-- BinX private ownership and delegated staff administration layer.
-- The private owner allowlist is never exposed through the Data API.
create schema if not exists private;

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('customer','support','finance_admin','compliance_admin','admin','super_admin'));

alter table public.profiles add column if not exists staff_status text not null default 'active'
  check (staff_status in ('active','suspended'));

create table if not exists private.owner_allowlist (
  email text primary key,
  role text not null check (role = 'super_admin'),
  created_at timestamptz not null default now()
);
insert into private.owner_allowlist(email, role)
values ('viralfactorysupport@gmail.com', 'super_admin')
on conflict (email) do update set role = excluded.role;

revoke all on schema private from public, anon, authenticated;
revoke all on private.owner_allowlist from public, anon, authenticated;

create table if not exists public.staff_invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  role text not null check (role in ('admin','finance_admin','compliance_admin','support')),
  status text not null default 'invited' check (status in ('invited','accepted','revoked','expired')),
  invited_by uuid not null references public.profiles(id),
  auth_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  revoked_at timestamptz,
  unique (email)
);
create unique index if not exists staff_invitations_email_lower_idx
  on public.staff_invitations(lower(email));
alter table public.staff_invitations enable row level security;
revoke all on public.staff_invitations from public, anon, authenticated;

create index if not exists profiles_staff_role_idx
  on public.profiles(role, staff_status) where role <> 'customer';
create index if not exists staff_invitations_status_idx
  on public.staff_invitations(status, created_at desc);

-- Promote the designated owner only after Supabase confirms the email address.
create or replace function private.sync_owner_role()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  normalized_email text;
  was_owner boolean := false;
  is_owner boolean := false;
begin
  normalized_email := lower(coalesce(new.email, ''));
  if tg_op = 'UPDATE' and old.email is distinct from new.email then
    select exists (select 1 from private.owner_allowlist oa
      where oa.email = lower(coalesce(old.email, ''))) into was_owner;
    if was_owner then
      update public.profiles set role = 'customer', staff_status = 'active', updated_at = now()
      where id = new.id and role = 'super_admin';
    end if;
  end if;
  if new.email_confirmed_at is not null then
    select exists (select 1 from private.owner_allowlist oa
      where oa.email = normalized_email and oa.role = 'super_admin') into is_owner;
    if is_owner then
      insert into public.profiles(id, role, staff_status) values (new.id, 'super_admin', 'active')
      on conflict (id) do update set role = 'super_admin', staff_status = 'active', updated_at = now();
    end if;
  end if;
  return new;
end;
$$;
revoke all on function private.sync_owner_role() from public, anon, authenticated;
drop trigger if exists binx_sync_owner_role on auth.users;
create trigger binx_sync_owner_role after insert or update of email, email_confirmed_at
on auth.users for each row execute function private.sync_owner_role();

insert into public.profiles(id, role, staff_status)
select u.id, 'super_admin', 'active'
from auth.users u join private.owner_allowlist oa on oa.email = lower(u.email)
where u.email_confirmed_at is not null and oa.role = 'super_admin'
on conflict (id) do update set role = 'super_admin', staff_status = 'active', updated_at = now();

comment on table public.staff_invitations is
  'Server-managed staff invitations. No anon/authenticated table access; service role only.';
