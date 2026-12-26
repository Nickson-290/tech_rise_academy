# Dedicated TechRise end-to-end test learner

The browser workflow reads only two repository Actions secrets. Credentials must never be committed or pasted into ChatGPT.

## Create the test learner

1. Open Supabase Dashboard → Authentication → Users.
2. Create a dedicated synthetic test account using a mailbox controlled by the project owner or test operator.
3. Use a unique password of at least 12 characters that is not reused anywhere else. The app's Have I Been Pwned check runs during sign-in.
4. Sign in once through the live TechRise site and complete the onboarding questionnaire so the test account has a learner profile.
5. Do not use a real student's account or real student submissions.

## Add the repository secrets

Open GitHub → `Nickson-290/tech_rise_academy` → Settings → Secrets and variables → Actions → New repository secret.

Add:
- `TCA_E2E_EMAIL`: the dedicated test learner's email address.
- `TCA_E2E_PASSWORD`: its unique password.

The workflow never prints either value. It reports only whether both are configured. Browser traces are disabled in CI to avoid storing form values in trace artifacts.

## What the authenticated browser tests cover

- The test learner can sign in and open Curriculum.
- If the test learner has completed the 28 coding prerequisites, Coding Lab is tested for running a project and saving/reloading its draft.
- If the prerequisites are incomplete, the Coding Lab editor test is skipped; the sign-in and Curriculum test still runs.

The public unauthenticated browser suite also tests the sign-in gate, password-reset request construction, and the privacy-preserving password-breach check. Password-reset email delivery itself cannot be verified until custom SMTP is configured and a real mailbox receives the message.
