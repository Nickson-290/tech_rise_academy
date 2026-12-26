# TechRise Auth email delivery setup

## Current state

The Supabase organization is on the Free plan. Supabase's shared default email sender is a best-effort testing service, limited to approximately two messages per hour and restricted to team-authorized recipients. It is not appropriate for public password reset or account email delivery.

Custom SMTP is supported on the Free plan, but it requires a verified sender domain and credentials from an email provider. The project has not been changed to use SMTP because no verified TechRise sender domain or provider credentials are available. Never invent these values.

## Setup path

1. Register a transactional email provider such as Resend, Brevo, Postmark, Amazon SES or SendGrid.
2. Add a domain you own to that provider and complete domain verification.
3. Publish the exact SPF and DKIM DNS records supplied by the provider. Publish a DMARC policy after confirming SPF/DKIM alignment.
4. Wait for the provider to show the domain as verified. Use a sender such as `no-reply@your-verified-domain`.
5. In Supabase Dashboard → Authentication → Email → SMTP Settings, enable custom SMTP and enter the provider's exact host, port, username, password/API key and sender address.
6. Set a sensible Auth email rate limit after provider setup. Do not set an unlimited rate.
7. Test password reset and any required confirmation emails to at least two independent mailbox providers. Check Auth logs and the provider's delivery/bounce logs.

## Important

- A domain must be owned or controlled by TechRise. A GitHub Pages URL is not a mail-sending domain.
- SMTP credentials are secrets. Enter them only in the Supabase Dashboard's secure settings, never in source code, browser config, GitHub commits or this chat.
- Do not disable email confirmation merely to work around the shared sender's limits.
- If no domain or provider credentials are available, leave the shared sender in place for limited testing and clearly label email delivery as not production-ready.

Official guide: https://supabase.com/docs/guides/auth/auth-smtp
