# Controlled load testing (staging only)

These k6 scripts are a safe starting point for measuring static page and Worker health traffic, plus authenticated Supabase progress reads.

## Safety guardrails

- Both scripts refuse to run unless `TCA_LOAD_TARGET=staging`.
- The public script blocks the current production GitHub Pages and Worker hosts.
- The database script blocks the current production Supabase project reference.
- Do not remove these checks to make a production test easier.
- Use a separate staging site, Supabase project, Worker deployment, API keys and synthetic learner account.
- Start with 5 virtual users. Increase only after checking provider quotas, logs and error rates. Get explicit approval before any sustained or higher-volume run.

## Install

Install k6 from the official k6 documentation on the machine used for testing.

## Public route / Worker health

```sh
TCA_LOAD_TARGET=staging \
TCA_BASE_URL=https://YOUR-STAGING-SITE.example \
TCA_WORKER_HEALTH_URL=https://YOUR-STAGING-WORKER.example \
k6 run load-tests/public-health.js
```

This measures homepage and Worker health endpoint response only. It does not call Gemini or prove AI inference latency.

## Authenticated Supabase progress read

```sh
TCA_LOAD_TARGET=staging \
TCA_SUPABASE_URL=https://YOUR-STAGING-PROJECT.supabase.co \
TCA_SUPABASE_PUBLISHABLE_KEY=YOUR_STAGING_PUBLISHABLE_KEY \
TCA_E2E_ACCESS_TOKEN=SHORT_LIVED_TEST_LEARNER_ACCESS_TOKEN \
k6 run load-tests/supabase-progress.js
```

Use a dedicated synthetic learner. The query selects only `feature_key` and relies on RLS to return that learner's own records. Do not paste tokens into shell history or commit them.

## What still needs separate measurement

- AI inference p50/p95 requires an authenticated staging request to the actual AI route and will consume model quota.
- Quiz creation and activity-image assessment are heavier and should be measured separately with explicit model-budget approval.
- Real user concurrency depends on database pool size, Durable Object throughput, Worker quotas, email provider limits and the hosting plan.
- Record p50/p95/p99, request mix, error rate, rate-limit responses and resource limits for each test. Do not extrapolate from the five-user starter profile.
