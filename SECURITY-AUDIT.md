# TechRise Academy — live security audit

Audit date: 2026-12-27  
Project: Supabase `pcwyvxomogqhjlqssaop`  
Scope: exposed public tables, RLS policies, storage, moderation controls, Edge Function authentication, Worker routes and repository secret scanning.

## Results

### Public database tables

All 9 public tables returned by the live schema inspection have RLS enabled:

- `learner_pilot_feedback`
- `student_class_feedback`
- `student_daily_lessons`
- `student_feature_progress`
- `student_learning_outcomes`
- `student_onboarding_profiles`
- `student_project_reports`
- `student_projects`
- `techrise_student_notices`

The live policy review found no policy using user-editable `user_metadata`. Moderator authorisation predicates use the trusted `app_metadata.techrise_role` claim. No public views were present in the exposed `public` schema during this inspection.

Anonymous table privileges were limited to SELECT on `student_projects`; the corresponding row policy exposes approved projects (plus the signed-in owner's own records and moderator-visible records). Other inspected tables did not grant anonymous table access.

### Ownership and moderation controls

- Student project INSERT policy requires the authenticated user to own the row, `pending_review` state, no featured flag and no publication timestamp.
- The `techrise_prepare_student_project` trigger reasserts those fields on student INSERT/UPDATE. A non-moderator edit resets the project to pending review, clears moderator notes, removes featured status and clears publication time.
- The trigger recognises moderators only through `auth.jwt()->'app_metadata'->>'techrise_role' = 'moderator'`.
- Student project reports are inserted as open by their reporter; the update policy is moderator-only.
- Student notices are controlled by moderator policies.
- The daily lesson trigger enforces one lesson per day, lesson sequence, quiz/activity single submission and server-derived completion state.
- Authenticated users cannot directly INSERT/UPDATE the protected daily quiz score, pass flag, activity score or status columns.

### Storage

The `class-activity-evidence` bucket is private, limited to 4 MiB and allows only JPEG, PNG and WebP. Its inspected policies allow authenticated learners to upload/read objects only within their own user-ID folder. No public bucket access was found.

### Edge Function and Worker

- Supabase Edge Function `techrise-assessment` is ACTIVE at version 5. Its gateway `verify_jwt` flag is false, so the function's own explicit `Authorization: Bearer` validation with `auth.getUser(token)` is essential. It currently performs that check before accepting assessment actions. Do not remove it or treat CORS as authentication.
- Assessment actions are `create-quiz`, `submit-quiz` and `submit-activity`; the function verifies lesson ownership and writes protected scores server-side.
- Worker POST routes are `/api/tutor`, `/api/assessment`, `/api/assess-project` and `/api/grade`. They require an allowed origin, bearer token validated against Supabase, and the global Durable Object guard. The health route is GET-only and does not expose secrets.
- The Worker reads `GEMINI_API_KEY` from its encrypted runtime environment. The assessment Edge Function reads privileged Supabase credentials server-side. Never place either value in browser code or repository files.
- CORS origin checks are defence in depth only; authentication and server-side ownership checks remain mandatory.

### Repository secret scan

GitHub code searches for common Gemini API key and Supabase secret-key literal prefixes returned no matching source files. This is a repository scan, not proof that a key was never exposed in commit history, workflow logs, local machines or third-party dashboards. Rotate a key if it may ever have been disclosed.

## Current outstanding findings

- Supabase reports `auth_leaked_password_protection` as a warning. Native HaveIBeenPwned password screening is unavailable on this project's current Free plan. The frontend's optional k-anonymity check is not an equivalent substitute.
- Six indexes are currently reported as unused. They are informational; do not remove them solely because the project has low traffic.
- The assessment Edge Function uses custom JWT validation because gateway verification is disabled. A future hardening change should enable gateway JWT verification after confirming all requests and CORS preflights work with the platform gateway; retain explicit ownership validation regardless.
- No authenticated adversarial test account was available in this audit. Policy inspection is not a substitute for attempting cross-account reads/writes with two real learner accounts and a moderator account.

## Recommended recurring checks

1. Re-run Supabase security/performance issues after every migration.
2. Test student A cannot read/write student B's records, cannot self-approve projects, cannot resolve reports, and cannot publish notices.
3. Test moderator actions with a dedicated moderator account and confirm a normal student cannot acquire the trusted app-metadata role.
4. Verify Worker secrets by checking only secret presence/type; never print values.
5. Rotate provider keys after suspected exposure and review audit logs.
