# BinX owner-controlled inputs

This document separates engineering work from provider credentials, security settings and business approvals that only the owner can supply. Never paste secrets into ChatGPT, GitHub issues, source files or screenshots. Enter them directly in the provider dashboards.

## Already provisioned

- Dedicated Supabase project: BinX, project reference glzxngqjdszdvlvuqfob, region eu-west-1.
- Supabase project status last checked: ACTIVE_HEALTHY.
- Fifteen migrations are recorded in the connected BinX database.
- Vercel project: binx, linked to stecy-dev443/binX.
- Supabase project URL and browser-safe publishable key are configured in Vercel.
- Vercel reports the custom domain binx.bbroot.com as verified.
- Default Vercel deployment domains are SSO-protected. A Daraja callback must use a public HTTPS host that Safaricom can reach without interactive login.

## 1. Required for hosted wallet and payment operations

The server-side SUPABASE_SERVICE_ROLE_KEY must be set as an encrypted Vercel environment variable for the intended test environment. The release status records this key as not yet confirmed usable.

In Vercel → project binx → Settings → Environment Variables:
- Name: SUPABASE_SERVICE_ROLE_KEY
- Environment: Preview first; Development only when needed.
- Value: the secret/service-role key from the BinX Supabase project's API settings.

Do not use the publishable/anon key in place of the service-role key. Never send the service-role value in chat, GitHub or source files. After setting it, redeploy the test Preview and verify the health/readiness result without printing the key.

## 2. Required for M-Pesa Daraja sandbox

Create/open the BinX Safaricom Daraja developer application and use sandbox credentials only.

Set these encrypted Vercel Preview variables:

- DARAJA_ENVIRONMENT=sandbox
- BINX_KYC_WORKFLOW_ENABLED=false
- DARAJA_LIVE_ENABLED=false
- DARAJA_CONSUMER_KEY — sandbox consumer key
- DARAJA_CONSUMER_SECRET — sandbox consumer secret
- DARAJA_SHORTCODE — sandbox shortcode
- DARAJA_PASSKEY — sandbox Lipa Na M-Pesa passkey
- DARAJA_CALLBACK_TOKEN — a high-entropy random shared secret
- DARAJA_CALLBACK_URL — exact public HTTPS callback URL, including the same token query parameter

Generate the callback token locally with Node.js, for example:
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"

Enter the generated value directly into Vercel as DARAJA_CALLBACK_TOKEN. Set DARAJA_CALLBACK_URL to the public endpoint plus /api/webhooks/daraja?token=<same-secret>, then register that exact URL in the Daraja sandbox application. Do not send the token in chat. Keep query-string logging disabled or redacted.

Important: Vercel's default deployment domains are SSO-protected in this project. Do not register a protected vercel.app URL as the callback. Although binx.bbroot.com is verified in Vercel, confirm that it serves the current callback implementation and is reachable without login before using it. A verified domain alone does not prove the correct code is deployed there.

The callback token protects the webhook from unsolicited requests. It does not replace Daraja status verification or the stored intent checks. A successful STK request response is not proof that a customer paid.

## 3. KYC workflow gate

BINX_KYC_WORKFLOW_ENABLED defaults to false. The customer upload form and administrator review queue remain paused because the hosted database is missing the release-branch KYC submission migration and required RPCs. Do not enable this variable until migration history is reconciled, the exact SQL is tested in an isolated Supabase branch, and both customer submission and staff review pass end-to-end verification. Automated identity verification is not connected; cases will remain manual review.

## 4. Current payment limitations

- No successful Daraja sandbox payment has been executed end-to-end.
- If an STK request times out after provider acceptance but before BinX receives its CheckoutRequestID, the intent remains pending and cannot currently be matched automatically.
- Never retry an unknown STK outcome blindly or match a payment by phone, amount or approximate time.
- Daraja B2C payout execution is not implemented. Approved withdrawal requests are not automatically paid.
- Keep all live Daraja settings disabled.

## 5. Business, compliance and operational decisions

These decisions and evidence cannot be invented by engineering:

- Legal entity name, registration jurisdiction and countries of operation.
- Legal/regulatory review and required authorizations for exchange, custody, payments and remittance activities.
- KYC/AML and sanctions-screening provider/process, escalation owner and record-retention policy.
- Customer support contact, complaint handling and dispute process.
- Approved supported assets, networks, minimum deposits/withdrawals and transaction limits.
- Owner-approved fee schedule, spread policy and customer terms.
- Safeguarded settlement account and reconciliation owner.
- Custody provider, key-management model, withdrawal approval policy and recovery plan.
- Liquidity/execution arrangements and approved initial spot pairs.

## 6. Release switches

Keep these disabled until the corresponding capability is implemented, tested and approved:

- BINX_KYC_WORKFLOW_ENABLED=false
- DARAJA_LIVE_ENABLED=false
- BINX_TRADING_ENABLED=false
- BINX_CRYPTO_DEPOSITS_ENABLED=false
- BINX_CRYPTO_WITHDRAWALS_ENABLED=false

P2P remains unavailable until escrow, dispute and release safeguards are implemented and tested. Automated KYC remains unavailable until an approved identity provider is connected and verified.

## 7. Secret handling

- Never commit .env.local or a real .env file.
- Never prefix server secrets with NEXT_PUBLIC_.
- Rotate any credential accidentally exposed.
- Use separate sandbox and production credentials.
- Do not turn on live mode merely to make a test pass.
