-- Secure KYC case foundation for assisted checks and human review.
create table if not exists public.kyc_cases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  identity_document_type text not null check (identity_document_type in ('national_id','passport')),
  issuing_country text not null default 'KE' check (issuing_country ~ '^[A-Z]{2}$'),
  status text not null default 'pending'
    check (status in ('pending','needs_more_info','approved','rejected','suspended','expired')),
  automation_status text not null default 'not_configured'
    check (automation_status in ('not_configured','queued','passed','review','failed')),
  automation_provider text,
  automation_reference text,
  automation_flags jsonb not null default '[]'::jsonb check (jsonb_typeof(automation_flags) = 'array'),
  document_object_paths jsonb not null default '[]'::jsonb check (jsonb_typeof(document_object_paths) = 'array'),
  selfie_object_path text,
  submitted_at timestamptz not null default now(),
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  review_reason text,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists kyc_cases_queue_idx on public.kyc_cases(status, submitted_at);
create index if not exists kyc_cases_user_idx on public.kyc_cases(user_id, created_at desc);
alter table public.kyc_cases enable row level security;
revoke all on public.kyc_cases from public, anon, authenticated;

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('binx-kyc-private', 'binx-kyc-private', false, 10485760,
  array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do update
set public = false, file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

comment on table public.kyc_cases is
  'Restricted KYC case metadata. Documents live in the private binx-kyc-private storage bucket; never expose document paths to customer clients.';
