# Providers and Integrations

Use this guide to document every external service the system depends on: authentication and one-time passcodes (OTP) by email or SMS, single sign-on, transactional email, push notifications, payments, file storage, AI models, maps, analytics and monitoring, hosting, domains, and databases. A provider guide lets someone set the service up again from nothing, and tells them what breaks when it fails.

## Vendor-neutral by design

The kit never assumes a vendor. Email might come from Google Workspace, Microsoft 365 or Outlook, a transactional email service, or a self-hosted server; SMS might come from any gateway. Before writing a guide, **ask which provider the project uses** and whether the user already has setup notes to follow. Write the guide for that provider and record the choice in the provider inventory.

## Location

- `05-operations/providers/README.md`: the provider inventory.
- `05-operations/providers/<category>/<PURPOSE>.md`: one guide per provider purpose, for example `auth/OTP_EMAIL_PROVIDER.md`, `auth/OTP_SMS_PROVIDER.md`, `payments/PAYMENT_GATEWAY.md`.
- `05-operations/configuration/ENVIRONMENT_VARIABLES.md`: every variable name, never a value.

## Provider inventory

| Service | Provider | Purpose | Features that depend on it | Owner | Plan or tier | Fallback | Guide |
|---|---|---|---|---|---|---|---|

## What every provider guide contains

1. **Purpose and dependents.** What the service does and which features break if it is down.
2. **Account and plan.** Who owns the account, plan or tier, quotas, and cost per unit.
3. **Configuration.** Environment-variable **names**, where each is set (local, hosting, CI), and dashboard settings. Never write a key, password, or token value.
4. **Templates and identity.** Message templates, sender name or number, domain or sender verification.
5. **Setup steps.** Numbered, each followed by a check that proves it worked.
6. **Testing.** Sandbox or test mode, test recipients or numbers, and how to verify without real cost or real users.
7. **Failure modes and fallback.** What the user sees on failure, retries, and the fallback (for example SMS falls back to email).
8. **Limits and abuse protection.** Rate limits, resend throttling, and protection against misuse.
9. **Compliance.** Consent, opt-out, data protection, and regional rules. Mark regional rules "confirm with your provider" unless verified for the project's country.
10. **Rotation and exit.** How to rotate credentials, and how to move to another provider.
11. **Verified.** The date and the evidence that the whole setup was tested end to end.

## Category checklists

**One-time passcodes (email or SMS).** Code length and character set; expiry time; maximum attempts before lockout; resend cooldown; codes stored only as hashes or not at all; codes never written to logs, analytics, or error messages; the message the user sees when a code does not arrive.

**SMS specifically.** Sender ID or number registration; country-specific registration rules (some countries require pre-registered sender IDs or message templates); cost per message and per country; delivery reports; how to test without sending to real numbers.

**Email specifically.** Sender domain authentication (SPF, DKIM, DMARC); bounce and complaint handling; the difference between transactional and bulk sending limits.

**Single sign-on.** Registered redirect URLs per environment; which identity claims are used; what happens when an account exists locally but not in the identity provider.

**Payments.** Sandbox versus live keys; webhook endpoints and signature verification; refunds and disputes; reconciliation with the provider's records.

**File storage.** Buckets and their access level; how uploads are authorized; signed-URL expiry; retention and cleanup of orphaned files.

**AI models.** Models and fallback order; spend limits; what data is sent and the provider's data-use terms; behavior when the model is unavailable.

## Records and evidence questions

| Documentation ID | Record | Purpose | Evidence question |
|---|---|---|---|
| DOC-12-01 | Provider inventory | Lists every external dependency. | Is every external service listed with provider, purpose, dependents, owner, tier, and fallback? |
| DOC-12-02 | Configuration names | Makes setup complete without leaking secrets. | Are all variable names and setting locations listed, with no secret values in the repository? |
| DOC-12-03 | Setup with checks | Makes setup reproducible. | Is each setup step followed by a check that proves it worked? |
| DOC-12-04 | Testing without cost | Allows safe verification. | Is a sandbox, test mode, or test-recipient method documented? |
| DOC-12-05 | Failure and fallback | Prepares for outages. | Are user-visible failure behavior, retries, and fallbacks documented? |
| DOC-12-06 | Limits and abuse | Prevents misuse and surprise cost. | Are rate limits, throttling, and quotas recorded? |
| DOC-12-07 | OTP safety | Protects one-time passcodes. | Are length, expiry, attempts, resend cooldown, storage, and logging rules stated? |
| DOC-12-08 | Compliance | Records consent and regional obligations. | Are consent, opt-out, data-protection, and regional rules recorded or marked for confirmation? |
| DOC-12-09 | Rotation and exit | Avoids lock-in and stale credentials. | Are credential rotation and provider migration steps documented? |
| DOC-12-10 | Verification date | Shows the guide still works. | Does each guide record when and how the full setup was last verified? |
