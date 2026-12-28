# TechRise Academy passwordless email sign-in setup

The website now uses email-only sign-in with a six-digit one-time code. There is no password field and no password-reset flow.

## 1. Configure both Supabase email templates

In Supabase Dashboard, open **Authentication → Email Templates**.

In **Authentication → Sign In / Providers → Email**, make sure email sign-ups are enabled and **Confirm email** is on. Update both templates below so the learner receives a numeric code rather than a magic link:

- **Magic Link or OTP**: include `{{ .Token }}` in the email body.
- **Confirm signup**: include `{{ .Token }}` in the email body.

Example body:

```html
<h2>Your TechRise sign-in code</h2>
<p>Enter this six-digit code in TechRise Academy:</p>
<p style="font-size:28px;font-weight:bold;letter-spacing:6px">{{ .Token }}</p>
<p>If you did not request this code, you can ignore this email.</p>
```

Do not leave a clickable confirmation link in either template if you want every learner to enter a code.

## 2. Configure email delivery for real learners

Supabase's default email sender is intended for testing and restricts delivery to authorised team addresses. Before public registration, configure a custom SMTP provider under **Authentication → SMTP Settings**.

Use a sender address that your email provider has verified. Do not put SMTP passwords, API keys, or other secrets in the GitHub repository or in ChatGPT.

## 3. Check URL configuration

Under **Authentication → URL Configuration**, set the Site URL to:

`https://nickson-290.github.io/tech_rise_academy/`

Allow the same URL as a redirect destination if your configuration requires it.

## 4. Test before announcing registration

Use an email address you control and verify all of these:

1. A new learner can request a code.
2. The code arrives in the inbox.
3. A correct code creates the learner account and session.
4. The learner sees the profile questions: preferred name, SS1/SS2/SS3, age range, interests, experience and 12-week goal.
5. A returning learner can request a new code and regain the same profile and progress.
6. An expired or incorrect code gives a clear error.
7. Repeated code requests are rate-limited.

The browser regression workflow tests the OTP interface and common error paths. Full live email journeys are intentionally not automated until a controlled test inbox is connected.
