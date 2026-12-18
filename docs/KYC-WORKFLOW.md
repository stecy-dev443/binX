# BinX KYC Workflow — Release-branch implementation

**Branch:** `feature/binx-polish-review`  
**Scope:** Customer identity submission, restricted private storage, compliance review and approval enforcement.  
**Production:** Untouched. This migration has not been applied to the live Supabase project.

## Existing foundation retained

- Private `kyc_cases` metadata table with RLS enabled and client table grants revoked.
- Private `binx-kyc-private` Storage bucket.
- Staff-only review page requiring an active authorized role and AAL2 MFA.
- Human review decisions: approve, reject or request more information.
- Automated identity verification remains explicitly marked as not connected.

## Customer workflow added

1. Customers may skip KYC during registration and return from the account dashboard.
2. The dashboard shows the current case state and reviewer note.
3. Customer submits legal name, date of birth, document type, issuing country, one ID/passport file, one selfie and an explicit processing-consent acknowledgement.
4. Server checks authentication, same-origin request, adult age, field formats, file MIME/signature and upload limits.
5. Files are uploaded server-side to the private bucket using a per-user random folder. No public document URLs or storage paths are sent to the customer.
6. A server-only database function creates or updates the case and records the submission audit event atomically.
7. The reviewer queue displays applicant name/email, document type, country, date of birth and short-lived signed evidence links.
8. Reviewer decision and audit event are written atomically. Every reviewer decision requires a reason.
9. When more information is requested, the customer can replace the submitted evidence and return the case to pending review.

## Transaction control

- KYC is not mandatory just to create an account.
- Deposit initiation remains available without forcing KYC at signup.
- Withdrawal submission is blocked both in the customer UI and on the server until a non-expired approved KYC case exists.
- Spot order execution is currently disabled in BinX, so there is no active order endpoint to gate in this preview.

## Security decisions

- Customer requests use the authenticated Supabase session; privileged storage/database work remains server-side.
- KYC table grants remain revoked for anon/authenticated roles; the server uses the service role only after verifying the signed-in user.
- Private documents are not publicly readable. Admin review links expire after five minutes.
- Uploads are limited to 2 MB per file and 4 MB combined to remain within serverless request-size constraints.
- File signatures are checked for JPEG, PNG, WebP and PDF rather than trusting browser MIME labels alone.
- Explicit consent timestamp and consent version are stored; no national ID number is copied into a separate plaintext field.
- Review and submission audit events are written inside database functions so a failed audit insert rolls back the state change.

## Not yet complete / release gates

- Automated document authenticity, face match, liveness, duplicate identity and sanctions/PEP checks are not connected. Human review remains the only decision path.
- No third-party KYC vendor is configured; no automated result is fabricated.
- Retention/deletion schedule, privacy notice wording, lawful basis and cross-border processing requirements require BinX's compliance/legal review before production use.
- The new SQL migration must be reviewed and applied through the controlled deployment process before the feature can work in any deployed environment.
- Run TypeScript, ESLint, unit tests and a Vercel preview build once the deployment allowance resets.
- Test customer submission, invalid file rejection, duplicate pending submission, needs-more-info resubmission, all three admin decisions, AAL2/role denial, private storage access, expiry and withdrawal API denial/approval using dedicated test accounts only.
- Confirm no document URL or PII appears in logs, browser storage, public endpoints or customer-to-customer queries.

## Current validation

Source-level review confirms the intended routes and role checks are present. No migration has been applied, no real identity documents have been uploaded, no live user records have been read or changed, and no authenticated customer/admin browser test or build has been completed. Treat this as a review-branch implementation, not a production-ready KYC certification.


## Hosted database status — 18 December 2026

The KYC submission migration (20261217060000_binx_kyc_submission_workflow.sql) exists in the release repository but is absent from the connected hosted Supabase migration history. The hosted kyc_cases table does not contain full_legal_name, date_of_birth, consented_at or consent_version, and generated hosted database types do not include submit_kyc_case or review_kyc_case.

The current customer API calls submit_kyc_case after uploading files. Against the hosted schema, that RPC is missing; the route returns a generic 503 and attempts to remove the just-uploaded files. The hosted KYC submission/review workflow must therefore be treated as unavailable, even though its source and local migration tests exist.

Do not ask customers to upload real identity documents or represent KYC as operational until migration drift is reconciled, the migration is tested in an isolated Supabase branch, and the hosted schema/RPCs are verified. No hosted migration was applied during this audit.

Automated identity verification remains unconfigured. Even after the submission migration is deployed, cases require human review; there is no connected face-match, liveness, document-authenticity or sanctions provider.


## Fail-closed application gate

The release branch now uses BINX_KYC_WORKFLOW_ENABLED. It defaults to false when unset and is explicitly false in .env.example.

While false:
- The customer page continues to show any available case status but does not render the document upload form.
- POST /api/kyc returns 503 after authentication and before reading multipart form data or uploading files.
- The administrator page displays a paused notice instead of the review queue.
- Administrator GET/PATCH KYC endpoints return 503 and do not read or mutate cases.

Do not set BINX_KYC_WORKFLOW_ENABLED=true until the hosted migration history is reconciled, the exact KYC submission/review SQL is tested in an isolated Supabase branch, the hosted columns and RPCs are confirmed, and customer submission plus staff review pass end-to-end tests. The switch does not connect an automated identity provider; all cases remain manual review.
