# TechRise Academy — production operations runbook

Last reviewed: 2026-12-27

## Current service boundaries

- Static frontend is published from this repository. A green GitHub Actions Pages deployment confirms publication, not successful sign-in or backend journeys.
- Supabase project: `pcwyvxomogqhjlqssaop`. The browser uses a publishable key; secret/service-role keys must remain server-side.
- The `techrise-assessment` Edge Function currently has platform JWT verification disabled and performs its own bearer-token validation with `auth.getUser(token)`. Keep that explicit validation on every request; never rely on CORS as authentication.
- AI Tutor is hosted separately on Cloudflare Workers. The Gemini key must be stored as an encrypted Worker secret and never appear in source, browser bundles, logs or error messages.

## Release procedure

1. Open a pull request; require validation and Playwright browser regression checks to pass.
2. Review the diff for accidental credentials, new public routes, changed RLS policies and dependency changes.
3. Merge only after reviewing the security and accessibility impact.
4. Confirm the Pages deployment run is successful and open the live site on desktop and a real phone.
5. Verify sign-in, reset-password UI, one lesson, quiz grading, progress reload and Coding Lab run/save/export with a dedicated test account.
6. If a critical journey fails, revert the release commit and confirm the previous Pages build is live.

## Email delivery

The repository contains the SMTP setup guide and branded templates. Public email delivery is not production-ready until a sending domain is owned and verified, SPF/DKIM (and preferably DMARC) are published, a transactional SMTP provider is configured in Supabase Auth, redirect URLs are allowlisted, and delivery is tested to multiple mailbox providers. The shared Supabase sender is rate-limited. See `EMAIL-DELIVERY.md`. Custom SMTP is not configured until a verified sender domain and provider credentials are supplied. Do not promise instant or unlimited email. Do not put SMTP passwords in GitHub source or frontend environment variables.

## Monitoring and incident response

- The scheduled GitHub Actions workflow checks the public homepage and Worker health endpoint every six hours. A failed run is an availability signal, not full synthetic monitoring.
- Every app page loads `tca-runtime.js`, which keeps a short, redacted in-memory browser diagnostic buffer and records basic navigation timings. Optional Sentry error reporting is wired but remains disabled until a Browser JavaScript DSN is added to `tca-config.js`. The integration disables default PII, strips URLs' query strings, removes request bodies, users, breadcrumbs and extra/context data, and does not enable session replay.
- Review Supabase Auth, Postgres, Storage and Edge Function logs after a report of login, progress or assessment failure.
- Record the UTC time, affected route, browser, request/trace identifier and a redacted error. Never collect passwords, access tokens, full email contents or student submissions in public issue reports.
- For suspected key exposure: rotate the affected provider key, update the encrypted secret, redeploy, verify health, and inspect recent usage. Never paste keys into chat or issue comments.
- For suspected student-data exposure: restrict the affected route/table immediately, preserve logs, revoke compromised sessions where appropriate, assess scope, and notify affected people/guardians according to applicable obligations.

## Backups and recovery

- GitHub provides source history; tag every production release and retain workflow artifacts.
- Supabase backup/point-in-time recovery availability depends on the project's plan. The current organization is on the Free plan; managed daily backups and PITR are not included. See `BACKUP-RESTORE.md` for the encrypted GitHub Actions logical backup and staging restore workflow.
- The scheduled encrypted backup workflow requires repository secrets `SUPABASE_DB_URL` and `BACKUP_ENCRYPTION_PASSPHRASE`. It retains encrypted artifacts for 90 days. Since the repository is public, never upload unencrypted dumps.
- A manual staging restore drill additionally requires `TCA_STAGING_DB_URL` and `TCA_STAGING_PROJECT_REF`. The restore workflow blocks the production project ref. A successful database restore still does not restore Auth users, Storage object bytes, Auth settings, Edge Functions or Worker secrets. A backup that has never been restored is not a proven recovery plan.
- Do not store learner evidence photos or database dumps in public GitHub artifacts.

## Capacity and performance

- Staging-only k6 starter scripts are in `load-tests/`; they refuse the current production hosts/project. They cover static homepage/Worker health and an authenticated RLS-scoped progress read, not AI inference or production capacity.
- No concurrent-user capacity or AI latency target is certified by these checks. Establish a baseline with a named test window, representative data, test-account pool, request mix and explicit rate limits before any load test.
- Do not run load tests against production without a controlled plan and explicit provider quota/budget approval. Start against a staging project and separate Worker secrets.
- Track p50/p95/p99 page load, database query latency, Edge Function duration, Worker response time, error rate, rate-limit responses and active sessions. Set alert thresholds only after a measured baseline.

## Required account-owner setup

- Configure verified custom SMTP in Supabase Auth.
- Add repository Actions secrets `TCA_E2E_EMAIL` and `TCA_E2E_PASSWORD` for a dedicated, non-personal test learner account. The account should already have completed onboarding and must contain no real learner data.
- Add `SUPABASE_DB_URL` and `BACKUP_ENCRYPTION_PASSPHRASE` to enable encrypted daily database exports. Add `TCA_STAGING_DB_URL` and `TCA_STAGING_PROJECT_REF` before running a restore drill.
- Create a Sentry Browser JavaScript project, then paste its public DSN into `tca-config.js` as `sentryDsn`. The DSN is public; do not put any Sentry auth token in the browser.
- Enable MFA on GitHub, Supabase and Cloudflare accounts; use least-privilege tokens and review access periodically.
- Configure and periodically test an encrypted backup destination and restore procedure.

## Password breach protection

- Supabase native leaked-password protection is a Pro-plan feature and remains unavailable on this Free organization. Do not claim the Supabase dashboard warning is cleared.
- The app has a client-side Have I Been Pwned k-anonymity check: it hashes the candidate password locally and sends only the first five SHA-1 hash characters to the Pwned Passwords range endpoint. Password changes fail closed if the service is unavailable; existing sign-in is not blocked by a temporary third-party outage. The browser regression suite tests the privacy-preserving request and unavailable-service behavior.
- To clear the native Supabase warning, the organization owner must upgrade to Pro and enable the native setting in Supabase Auth password settings. This has a recurring cost and must not be done without approval.
