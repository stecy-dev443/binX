-- Provision a zero-balance KES wallet and matching liability ledger account
-- for every new customer. This does not create funds or permit withdrawals.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles(id, display_name)
  values (new.id, nullif(new.raw_user_meta_data ->> 'display_name', ''))
  on conflict (id) do nothing;

  perform public.open_wallet_account(new.id, 'KES');
  return new;
end;
$$;

-- Bring existing customer accounts onto the same default-wallet path.
select public.open_wallet_account(id, 'KES')
from public.profiles;
