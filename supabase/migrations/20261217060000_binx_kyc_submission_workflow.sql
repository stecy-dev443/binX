-- Customer KYC submission, resubmission and atomic audit trail.
alter table public.kyc_cases
  add column if not exists full_legal_name text,
  add column if not exists date_of_birth date,
  add column if not exists consented_at timestamptz,
  add column if not exists consent_version text;

create unique index if not exists kyc_cases_one_active_per_user_idx
  on public.kyc_cases(user_id)
  where status in ('pending','needs_more_info');

create or replace function public.submit_kyc_case(
  p_user_id uuid,
  p_full_legal_name text,
  p_date_of_birth date,
  p_identity_document_type text,
  p_issuing_country text,
  p_document_paths jsonb,
  p_selfie_path text,
  p_consented_at timestamptz,
  p_consent_version text
)
returns table(case_id uuid, case_status text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  existing_id uuid;
  saved_id uuid;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'service role required';
  end if;
  if p_user_id is null or nullif(btrim(p_full_legal_name), '') is null
     or p_date_of_birth is null or p_consented_at is null
     or p_consent_version <> 'binx-kyc-consent-v1' then
    raise exception 'invalid KYC submission';
  end if;
  select id into existing_id
  from public.kyc_cases
  where user_id = p_user_id and status = 'needs_more_info'
  order by submitted_at desc limit 1 for update;

  if existing_id is not null then
    update public.kyc_cases
      set full_legal_name = p_full_legal_name,
          date_of_birth = p_date_of_birth,
          identity_document_type = p_identity_document_type,
          issuing_country = p_issuing_country,
          document_object_paths = p_document_paths,
          selfie_object_path = p_selfie_path,
          consented_at = p_consented_at,
          consent_version = p_consent_version,
          status = 'pending',
          automation_status = 'not_configured',
          automation_provider = null,
          automation_reference = null,
          automation_flags = '[]'::jsonb,
          submitted_at = now(),
          reviewed_by = null,
          reviewed_at = null,
          review_reason = null,
          updated_at = now()
      where id = existing_id
      returning id into saved_id;
  else
    insert into public.kyc_cases(
      user_id, full_legal_name, date_of_birth, identity_document_type,
      issuing_country, document_object_paths, selfie_object_path, consented_at, consent_version
    ) values (
      p_user_id, p_full_legal_name, p_date_of_birth, p_identity_document_type,
      p_issuing_country, p_document_paths, p_selfie_path, p_consented_at, p_consent_version
    ) returning id into saved_id;
  end if;

  insert into public.audit_events(actor_id, action, target_type, target_id, details)
  values (p_user_id, 'kyc.submitted', 'kyc_case', saved_id::text,
    pg_catalog.jsonb_build_object('document_type', p_identity_document_type, 'issuing_country', p_issuing_country, 'consent_version', p_consent_version));

  return query select saved_id, 'pending'::text;
end;
$$;
revoke all on function public.submit_kyc_case(uuid,text,date,text,text,jsonb,text,timestamptz,text) from public, anon, authenticated;
grant execute on function public.submit_kyc_case(uuid,text,date,text,text,jsonb,text,timestamptz,text) to service_role;

create or replace function public.review_kyc_case(
  p_case_id uuid,
  p_reviewer_id uuid,
  p_decision text,
  p_reason text
)
returns table(case_id uuid, case_status text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  saved_status text;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'service role required';
  end if;
  if p_decision not in ('approved','rejected','needs_more_info') then
    raise exception 'invalid decision';
  end if;
  if p_decision <> 'approved' and nullif(btrim(p_reason), '') is null then
    raise exception 'review reason required';
  end if;

  update public.kyc_cases
    set status = p_decision,
        reviewed_by = p_reviewer_id,
        reviewed_at = now(),
        review_reason = nullif(btrim(p_reason), ''),
        updated_at = now()
    where id = p_case_id and status in ('pending','needs_more_info')
    returning status into saved_status;

  if saved_status is null then return; end if;

  insert into public.audit_events(actor_id, action, target_type, target_id, details)
  values (p_reviewer_id, 'kyc.' || p_decision, 'kyc_case', p_case_id::text,
    pg_catalog.jsonb_build_object('reason', nullif(btrim(p_reason), '')));

  return query select p_case_id, saved_status;
end;
$$;
revoke all on function public.review_kyc_case(uuid,uuid,text,text) from public, anon, authenticated;
grant execute on function public.review_kyc_case(uuid,uuid,text,text) to service_role;
