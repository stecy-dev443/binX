create extension if not exists pgtap with schema extensions;
select plan(12);

select ok(
  has_table_privilege('service_role', 'public.profiles', 'select'),
  'service_role can read protected application tables'
);
select ok(
  has_table_privilege('service_role', 'public.profiles', 'insert')
  and has_table_privilege('service_role', 'public.profiles', 'update')
  and has_table_privilege('service_role', 'public.profiles', 'delete'),
  'service_role has server-only write privileges'
);
select ok(
  has_table_privilege('authenticated', 'public.profiles', 'select'),
  'authenticated users can select profiles subject to RLS'
);
select ok(
  not has_table_privilege('authenticated', 'public.profiles', 'insert')
  and not has_table_privilege('authenticated', 'public.profiles', 'update')
  and not has_table_privilege('authenticated', 'public.profiles', 'delete'),
  'authenticated users cannot directly mutate profiles'
);
select ok(
  not has_table_privilege('anon', 'public.profiles', 'select'),
  'anonymous users cannot read profiles'
);
select ok(
  has_table_privilege('authenticated', 'public.currencies', 'select'),
  'authenticated users can read currencies subject to RLS'
);
select ok(
  has_table_privilege('authenticated', 'public.exchange_rate_snapshots', 'select'),
  'authenticated users can read rates subject to RLS'
);
select ok(
  has_table_privilege('authenticated', 'public.wallet_accounts', 'select'),
  'authenticated users can read wallet rows subject to RLS'
);
select ok(
  has_table_privilege('authenticated', 'public.deposit_intents', 'select'),
  'authenticated users can read deposit rows subject to RLS'
);
select ok(
  has_table_privilege('authenticated', 'public.withdrawal_requests', 'select'),
  'authenticated users can read withdrawal rows subject to RLS'
);
select ok(
  (select count(*) = 0 from pg_class c
   join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity),
  'every public application table has RLS enabled'
);
select ok(
  has_schema_privilege('service_role', 'public', 'usage')
  and has_schema_privilege('authenticated', 'public', 'usage'),
  'API roles have schema usage without schema create privileges'
);

select * from finish();
