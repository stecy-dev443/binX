-- Allow draft journal entries to be edited and posted, but keep posted entries immutable.
-- The original trigger returned OLD on UPDATE, silently discarding legitimate
-- draft-to-posted transitions. Returning NEW for draft updates restores posting.

create or replace function private.prevent_posted_journal_entry_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status = 'posted' then
    raise exception 'Posted journal entries are immutable';
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;

  return new;
end;
$$;
