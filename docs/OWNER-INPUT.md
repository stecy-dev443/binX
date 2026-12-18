# Owner-controlled setup inputs

The application, database foundation, deployment project and Preview workflow already exist. This file lists the external information and approvals that only the BinX owner can provide. **Never paste secrets into ChatGPT, GitHub issues, source files or screenshots.** Enter them directly in the named provider dashboard.

## Already configured

- Dedicated Supabase project: `glzxngqjdszdvlvuqfob` (EU West / Ireland).
- Vercel project: `binx`, linked to `stecy-dev443/binX`.
- Supabase project URL and browser-safe publishable key in Vercel Preview, Production and Development.
- Eight database migrations applied to the dedicated Supabase project.
- Preview deployment and protected production configuration.
- Public Binance market-data reference feed. This is not BinX liquidity.

## 1. Required now — server-side Supabase key

<badge>Owner action required</badge>

Open the [BinX Supabase API keys page](https://supabase.com/dashboard/project/glzxngqjdszdvlvuqfob/settings/api-keys). Copy the **secret/service-role key** (the server-side secret, not the publishable key).

Add it in [Vercel → BinX → Environment Variables](https://vercel.com/voss13/binx/settings/environment-variables):

| Name | Value | Environments |
|---|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | Paste the Supabase secret key directly into Vercel | Preview, Production, Development |

Keep it server-only. Do not add a `NEXT_PUBLIC_` prefix. Do not send it to me. Redeploy the Preview after saving it. This is required for wallet and privileged server-side database routes.

## 2. Required for M-Pesa sandbox testing

Create/open a Safaricom Daraja developer application for BinX at the [Daraja portal](https://developer.safaricom.co.ke/). Use sandbox credentials first.

Enter these in Vercel Environment Variables (Preview first; Production stays disabled):

| Name | Owner must supply |
|---|---|
| `DARAJA_ENVIRONMENT` | `sandbox` |
| `DARAJA_LIVE_ENABLED` | `false` |
| `DARAJA_CONSUMER_KEY` | Daraja sandbox consumer key |
| `DARAJA_CONSUMER_SECRET` | Daraja sandbox consumer secret |
| `DARAJA_SHORTCODE` | Sandbox shortcode supplied by Daraja |
| `DARAJA_PASSKEY` | Sandbox Lipa Na M-Pesa passkey |
| `DARAJA_CALLBACK_URL` | Exact HTTPS Preview URL ending `/api/webhooks/daraja` |

Also confirm whether the intended live merchant account will be a PayBill or Till. Do not use live credentials or enable live mode for development testing. A callback URL must be configured in the Daraja app and match the Vercel value exactly.

## 3. Domain ownership — BinX.com

The domain is not yet attached to Vercel. The owner must:
1. Confirm ownership of `binx.com` or choose another available domain.
2. Purchase/register it through a registrar if not already owned.
3. Add the domain under [Vercel → BinX → Settings → Domains](https://vercel.com/voss13/binx/settings).
4. Apply the exact DNS records Vercel displays at the registrar.
5. Verify the domain in Vercel, then set the final canonical URL and Supabase Auth redirect allow-list.

Do not change the production domain until the owner confirms domain control and the release gates are complete.

## 4. Business, compliance and operational decisions

These are decisions and evidence, not API keys. They cannot be invented by the developer.

- Legal entity name, registration jurisdiction and company registration details.
- Countries in which BinX will accept customers.
- Legal/regulatory review and any required exchange, custody, payments or remittance authorizations.
- KYC/AML and sanctions-screening provider/process, escalation owner and record-retention policy.
- Customer support email, phone, complaint handling and dispute process.
- Owner-approved supported assets, networks, minimum deposits/withdrawals and transaction limits.
- Approved fee schedule, spread policy and customer terms.
- Safeguarded settlement bank account and reconciliation owner.
- Custody provider / wallet infrastructure, supported chains, key-management model, withdrawal approval policy and incident recovery plan.
- Liquidity arrangements and market-maker/exchange agreements. Public Binance data is only a display reference; it cannot be represented as BinX liquidity.

## 5. Decisions needed before live trading

- Which spot pairs BinX will list initially.
- Maker/taker fees and any minimum order sizes.
- Whether the first release is custodial or non-custodial.
- Which custody provider and blockchain networks are approved.
- Whether BinX will operate its own matching engine or integrate a regulated execution venue.
- Market surveillance, price bands, rate limits, circuit breakers and emergency trading halt authority.

No customer trading, crypto deposits or crypto withdrawals should be enabled until these decisions are implemented and independently tested.

## 6. Safe handoff sequence

1. Add `SUPABASE_SERVICE_ROLE_KEY` in Vercel; never send it in chat.
2. Tell me only that it has been added. I can check whether the variable is populated without reading or displaying its value.
3. Add Daraja sandbox credentials and callback URL when available.
4. Confirm domain ownership and add the domain in Vercel.
5. Supply the non-secret business/compliance decisions above.
6. Run the Preview acceptance suite and review each failed gate.
7. Keep production, real-money trading and live payouts disabled until every required gate passes.

## Secret handling

- Never commit `.env.local` or a real `.env` file.
- Never put server secrets in variables beginning with `NEXT_PUBLIC_`.
- Rotate any credential that is accidentally exposed.
- Use separate sandbox and production credentials.
- Do not turn on `DARAJA_LIVE_ENABLED` or production mode merely to make a test pass.
