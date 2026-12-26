# TechRise encrypted database backups and restore drills

## What this automation does

- Runs once daily at 03:15 UTC and can be started manually.
- Uses Supabase CLI v3.5.0's supported logical-dump commands for custom roles, application schema, migration history and application data.
- Encrypts the archive with GPG AES-256 before it is uploaded to GitHub Actions artifact storage.
- Retains the encrypted artifact for 90 days.
- Provides a separate manual restore drill that refuses the production project reference.

The repository is public. Anyone who can read the repository may be able to download workflow artifacts, so **never upload an unencrypted database dump**. The backup passphrase is never committed and must be stored only as a GitHub Actions secret.

## Required GitHub Actions secrets

Open **GitHub → Nickson-290/tech_rise_academy → Settings → Secrets and variables → Actions → New repository secret**.

Create:

1. `SUPABASE_DB_URL`: the TechRise Supabase **Session pooler** PostgreSQL connection string from the Supabase Connect panel. Use the connection string with the database password already inserted. GitHub-hosted runners are IPv4-only; the direct database hostname may not work without the IPv4 add-on.
2. `BACKUP_ENCRYPTION_PASSPHRASE`: a randomly generated passphrase of at least 24 characters. Keep an independent copy in a secure password manager or offline recovery location. If it is lost, the encrypted backups cannot be decrypted.

Do not paste either value into chat, commit them, or put them in a workflow file.

After both secrets exist, open **Actions → Encrypted Supabase database backup → Run workflow**. Confirm the workflow completes and that the artifact named `techrise-db-backup` contains only the encrypted `.gpg` file and its checksum.

## What is included and excluded

The Supabase CLI backup process deliberately excludes Supabase-managed schemas such as Auth and Storage. This archive contains the custom application database schema/data and migration history, plus role definitions. It is **not a complete Supabase project image**.

It does not independently back up:
- Auth user accounts, password hashes, identities or active sessions.
- Storage file bytes, including learner activity evidence images (only application metadata that lives in the included application schema is present).
- Auth provider/SMTP settings, API keys, Edge Function deployments/secrets, Worker secrets, or other dashboard configuration.

Those services require separate export/backup procedures. Do not claim full disaster recovery until those separate assets are protected too.

## Restore drill (staging only)

Create a separate, disposable Supabase staging project. Do not use the production project. It must be empty or intentionally disposable because the restore writes schema and data.

Add these additional repository Actions secrets:

- `TCA_STAGING_DB_URL`: the staging project's Session pooler connection string.
- `TCA_STAGING_PROJECT_REF`: the staging project's project reference (must not be `pcwyvxomogqhjlqssaop`).

To run the drill:

1. Open the successful backup workflow run in GitHub Actions and copy its numeric run ID.
2. Open **Actions → Restore encrypted backup to staging (manual drill) → Run workflow**.
3. Enter that backup run ID.
4. Review the target project reference and start the workflow.
5. Confirm both restore steps complete. Then inspect the staging tables, row counts, migration history, RLS policies, triggers and a representative learner workflow.

The workflow checks that the staging URL contains the configured staging project ref and rejects the production project ref. It does not run automatically and must never be pointed at production.

## Retention and recovery limits

- GitHub artifact retention is 90 days; it is not indefinite archival.
- Keep a second encrypted copy in a separate private/offsite location if long-term recovery is required.
- Supabase Free does not include managed daily backups or PITR. This GitHub workflow is a logical export workaround, not a replacement for Supabase's managed physical backups.
- A backup is not a proven recovery plan until the restore drill has succeeded.
- After a restore, separately reconfigure Auth settings, Storage files, Edge Functions, Worker secrets, SMTP and project-level settings.

## Official references

- Supabase backup guide: https://supabase.com/docs/guides/platform/backups
- Supabase CLI backup and restore: https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore
- Supabase GitHub Actions backup example: https://supabase.com/docs/guides/deployment/ci/backups
