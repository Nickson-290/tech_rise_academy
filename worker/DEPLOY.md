# Deploying the TechRise AI Tutor Worker

The website calls the separate Cloudflare Worker at `https://techrise-ai-tutor.altigoalt.workers.dev`. Changes to `worker/src/index.js` in GitHub do **not** change the live Worker until the Worker is deployed.

## One-time GitHub deployment setup

Add these two repository Actions secrets in GitHub: **Settings → Secrets and variables → Actions → New repository secret**.

- `CLOUDFLARE_API_TOKEN`: a Cloudflare API token with permission to edit/deploy Workers for the account.
- `CLOUDFLARE_ACCOUNT_ID`: the Cloudflare account ID that owns `techrise-ai-tutor`.

Do not put the Gemini API key in GitHub or in this repository. The existing `GEMINI_API_KEY` must remain a Worker secret in Cloudflare.

## Deploy

After the two GitHub secrets are added, changes to `worker/` on `main` automatically trigger `.github/workflows/deploy-ai-tutor.yml`. You can also run it manually from GitHub → Actions → Deploy TechRise AI Tutor Worker → Run workflow.

## Verify

Open `https://techrise-ai-tutor.altigoalt.workers.dev/` in a browser. The health response should show `online: true`, `model: gemini-3.8-flash` (unless deliberately changed) and `apiKeyConfigured: true`. This confirms the deployed Worker has its secret configured, but does not prove Gemini can generate a response.

Then send a real message in the TechRise website AI Tutor. A successful response confirms the full browser → Worker → Gemini path.

## Common failures

- `apiKeyConfigured: false`: add the `GEMINI_API_KEY` Worker secret in Cloudflare and redeploy.
- HTTP 429: the Gemini project has reached its current rate limit; check Google AI Studio usage and try later.
- HTTP 401/403: check the Gemini API key and whether the Gemini API is enabled for its Google project.
- HTTP 404: check the model ID configured in `worker/wrangler.toml` or the Cloudflare Worker variables.
- Browser says it cannot reach the secure service: confirm the Worker deployment completed and that the website is served from an HTTPS `*.netlify.app` origin.

The configured `gemini-3.8-flash` model is a supported Gemini Developer API model. A valid model ID alone does not confirm that the deployed key has quota or API access.
