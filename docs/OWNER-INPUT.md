# Owner-controlled external dependencies

These are not routine coding decisions and must be supplied or approved by the owner.

## Needed next for integration testing

1. A dedicated BinX Supabase project reference and project URL.
2. The public anon/publishable key for the web application.
3. A server-only service-role key stored in encrypted deployment environment settings (never in GitHub or a browser variable).

Do not reuse the AURUM or PROJECT NEXUS financial databases. BinX needs its own isolated project.

## Needed for Daraja sandbox

- Consumer key and consumer secret from the BinX Daraja sandbox app.
- STK shortcode and Lipa Na M-Pesa passkey.
- Confirmation whether the shortcode is a PayBill or Buy Goods/Till.
- Public HTTPS callback URL after the application has a reachable preview deployment.

## Needed before live funds

- Safaricom production API approval and business onboarding.
- Confirmed settlement destination and reconciliation evidence.
- Legal/regulatory authorization for the exact exchange, custody and remittance activities offered.
- Custody and liquidity arrangements for every supported asset/currency.
- Owner-approved fee schedule, limits, KYC/AML and sanctions procedures.

Never place secrets in source files, issue comments, commit messages or screenshots. Configure secrets in the hosting provider's encrypted environment settings.
