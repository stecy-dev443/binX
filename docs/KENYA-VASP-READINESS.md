# Kenya Virtual Asset Service Provider Readiness

**Prepared:** 14 December 2026  
**Purpose:** Product and engineering release-gate checklist for BinX.  
**Status:** Research aid only; not a legal opinion, licence determination, or evidence that BinX is authorised to operate.

## Why this is a product requirement

Kenya's Virtual Asset Service Providers Act, 2025 commenced on 4 November 2025. The 2026 Virtual Asset Service Providers Regulations and regulator licensing checklists add implementation detail. A crypto exchange interface must not be treated as permission to provide exchange, custody, transfer, conversion, or wallet services.

The Act's First Schedule distinguishes:
- **Virtual asset exchange / trading, clearing and settlement:** designated to the Capital Markets Authority (CMA).
- **Virtual asset wallet provider / custodial wallet services:** designated to the Central Bank of Kenya (CBK).

The exact activities BinX performs, its custody model, fiat rails, customer types and legal entity determine the applicable authorisations. Obtain Kenyan legal advice and written regulator clarification before offering any regulated service.

## Requirements mapped to engineering work

| Regulatory theme | Product / engineering control | Release evidence required |
|---|---|---|
| Licensing and scope (Act ss. 8–12; First Schedule) | Feature flags must be scoped to the authorised entity, activity and jurisdiction. No public trading/custody service merely because a screen exists. | Relevant licence(s), conditions, legal-entity details, regulator correspondence and approved product scope. |
| Customer due diligence (2026 Regulations, customer onboarding provisions) | KYC onboarding state machine; identity verification; sanctions/PEP/adverse-media screening; risk scoring; enhanced due diligence and periodic refresh where required. | Approved provider/process, test cases, audit trail, escalation and rejection handling. |
| Point-of-service disclosures (2026 Regulations, reg. 31) | Display provider identity, service description, rates, terms, charges and customer-care contact at the point of service. | Approved customer-facing disclosures and version history. |
| Asset admission due diligence (2026 Regulations, reg. 33) | Token listing committee workflow: issuer and regulatory status, liquidity, market maturity, technical/security audit, consumer risks, and documented approval. | Signed listing file, ongoing monitoring and delisting/suspension policy for each supported asset. |
| Integrity and conflicts (Act ss. 21, 23–24) | Conflicts register, fair marketing review, market-abuse controls, surveillance and documented incident/escalation procedures. | Approved policies, surveillance coverage, alerts, investigations and management reporting. |
| Customer asset safeguarding (Act ss. 24 and 31) | Segregated customer-asset records; no commingling with company funds; wallet/custody controls; reconciliation; key management; withdrawal approvals and limits. | Custody provider contracts, wallet architecture, key ceremony, independent assurance, reconciliations and recovery drills. |
| Capital, solvency and insurance (Act s. 22) | Finance/treasury controls and management reporting aligned to the applicable licence category and prescribed requirements. | Capital and liquidity plan, insurance evidence and audited financial controls. |
| AML/CFT/CPF and targeted financial sanctions (Act Part V; 2026 Regulations) | Risk-based monitoring, suspicious activity escalation/reporting, sanctions controls, Travel Rule assessment where applicable, records and staff training. | AML programme, independent testing, monitoring scenarios and regulator-ready records. |
| Cybersecurity, privacy and records (Act ss. 10, 24, 46) | Secure SDLC, least privilege, MFA/step-up authorisation, secrets management, immutable audit logs, encryption, incident response, retention and data-subject workflows. | Penetration test, access review, incident exercise, privacy assessment and backup/restore evidence. |
| Business continuity and customer protection (Act s. 24) | Disaster recovery, customer complaints, support escalation, consumer education and operational resilience. | Recovery objectives, successful restore tests, complaint metrics and published support channels. |
| Audit and governance (Act s. 24) | Segregation of duties, board/management oversight, documented policies, periodic control testing and audited statements. | Governance records, internal audit findings and annual audit arrangements. |

## Required platform boundaries

1. **Public market feeds are not an exchange engine.** Binance ticker, depth, trade and funding streams displayed in BinX are external reference data only.
2. **A wallet screen is not custody.** Customer balances must come from BinX's reconciled ledger and, for virtual assets, be supported by an authorised custody model.
3. **A disabled button is not a risk control.** Server-side authorization, transaction-specific approval, idempotency, limits, monitoring and settlement controls must exist before an action can be enabled.
4. **No fake reserves, proof-of-reserves, executions, rewards, balances or customer activity.**
5. **Fail closed.** If licensing, custody, liquidity, identity, screening, reconciliation, monitoring or incident controls are unavailable, the affected financial activity remains disabled.

## BinX release gates

- [ ] Kenyan counsel confirms BinX's legal entity, activity classification, jurisdictional reach and applicable regulator(s).
- [ ] Applicable exchange and/or wallet-provider authorisations are obtained and conditions mapped to product controls.
- [ ] Customer onboarding, KYC/CDD, sanctions and ongoing monitoring are operational and tested.
- [ ] Asset listing due diligence and governance are approved.
- [ ] Customer-asset segregation, custody, key management and reconciliations are independently reviewed.
- [ ] Matching, order lifecycle, settlement, fees, limits and market surveillance are tested end-to-end.
- [ ] Capital, solvency, liquidity and insurance requirements are satisfied.
- [ ] Cybersecurity, privacy, incident response, business continuity and disaster recovery are independently tested.
- [ ] Customer disclosures, complaints, education and support are ready.
- [ ] Final legal, compliance, security and operational sign-off is documented before enabling public financial activity.

## Primary sources

- Kenya Law — [Virtual Asset Service Providers Act, 2025 (Act No. 20 of 2025)](https://kenyalaw.org/akn/ke/act/2025/20/eng@2025-11-04)
- Central Bank of Kenya — [Virtual Asset Service Providers Regulations, 2026](https://www.centralbank.go.ke/wp-content/uploads/2026/11/The-Virtual-Asset-Service-Providers-Regulations-2026.pdf)
- Capital Markets Authority — [Virtual Asset Service Providers licensing checklists](https://www.cma.or.ke/virtual-assets-service-providers-checklists/)

**Important:** Regulations, checklists, regulator guidance and interpretations may change. Reconfirm the current official position with Kenyan counsel and the relevant regulator before launch.
