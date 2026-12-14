# Administrator controls

- Privileged pages and APIs require a customer profile role of `finance_admin` or `super_admin`.
- Privileged actions require Supabase Auth MFA assurance level `aal2`.
- Admins can enroll or verify a TOTP authenticator at `/admin/security`.
- Withdrawal review calls a server-only RPC; the database function checks the admin profile role again and records an audit event.
- Rejection requires a reason and releases the reserved amount because rejected requests are excluded from active reservations.
- Approval is not payout confirmation. A separate provider verification step must call the payout completion routine.
- Never grant admin roles from user-editable metadata or the public client. Role assignment is an owner-controlled database operation after identity verification.

No admin account has been provisioned in the BinX project yet. The Supabase project is not connected, so these routes and database functions have not been integration-tested.
