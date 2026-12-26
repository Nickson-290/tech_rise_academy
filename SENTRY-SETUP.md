# TechRise browser error reporting (Sentry)

## Integration status

The shared runtime has an optional Sentry Browser JavaScript integration. It is disabled by default because no Sentry project DSN has been configured. No external error events are sent while `sentryDsn` is empty.

## Enable it

1. Create a Sentry account and a **Browser JavaScript** project.
2. Open the project's Client Keys / DSN settings and copy the public DSN.
3. Edit `tca-config.js` and set only the public DSN:

   ```js
   window.TCA_CONFIG = Object.freeze({
     sentryDsn: "https://PUBLIC_KEY@o0.ingest.sentry.io/PROJECT_ID"
   });
   ```

4. Commit and deploy the config change. The DSN is a public identifier, not a Sentry auth token. Never place an organization auth token or secret key in this file.
5. Open the live site, then check Sentry's Issues page for a test error generated in a controlled staging session. Do not deliberately throw errors on the production site.

## Privacy defaults

- `sendDefaultPii: false`.
- Session Replay is not loaded or enabled.
- Performance tracing is disabled (`tracesSampleRate: 0`).
- Before sending, the integration removes user identity, request headers/cookies/body/query string, breadcrumbs, extra data and contexts; request URLs are reduced to origin plus pathname.
- Error messages and exception values are redacted for email-like strings, JWT-like tokens and password/API-key assignments.
- Events are sampled at 25%.

Review Sentry's data retention and access settings before enabling it for learners. Keep learner names, email addresses, quiz answers, activity evidence and private project content out of error messages.

Official Sentry browser setup: https://docs.sentry.io/platforms/javascript/install/loader/
