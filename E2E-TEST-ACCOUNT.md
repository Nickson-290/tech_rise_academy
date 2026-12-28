# TechRise passwordless email test plan

TechRise now uses passwordless email sign-in. Learners enter their email, receive a six-digit one-time code, and verify it. No password or password-reset flow is used by the website.

## Live test account

Use a dedicated test mailbox controlled by the project owner or test operator. Do not use a real student's account or real student submissions.

1. Configure custom SMTP for the Supabase project.
2. Update both the **Magic Link or OTP** and **Confirm signup** email templates to include `{{ .Token }}`.
3. Use the live TechRise site to request a code for the dedicated test mailbox.
4. Verify the code and complete the learner profile questionnaire.
5. Sign out, request a new code for the same email, and confirm the existing profile and progress are restored.

## Automated browser tests

The GitHub Actions workflow tests:

- Email-only sign-in UI, with no password or password-reset controls.
- Clear feedback when the Supabase client cannot load.
- Duplicate-submit protection and OTP rate-limit messaging.
- Expired-code messaging.

Full live account journeys are intentionally skipped in CI because they require access to a controlled inbox to retrieve a fresh one-time code. Do not add passwords, OTPs, SMTP credentials or API keys as repository files or paste them into ChatGPT.
