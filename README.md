# TechRise Academy

**Learn Technology. Build Your Future.**

TechRise Academy is a beginner-focused technology learning website designed to help young people find a clear starting point and build confidence with digital skills.

## What works

- Responsive landing page and project mission.
- A structured 12-week beginner curriculum.
- 84 daily learning guides with day-specific teaching points, practical activities and reflection prompts.
- A student learning journal that saves written reflections locally and requires a response before marking a day complete.
- An AI Tutor interface that sends the selected daily lesson context to a secure Cloudflare Worker when the service is available.
- Local completion tracking and daily written reflections saved in the visitor's browser.
- Mobile-friendly layout and accessible navigation.

## Curriculum

1. Computer fundamentals
2. Staying safe online
3. Files, folders and digital organisation
4. Understanding the internet
5. Coding: instructions and sequences
6. Coding: loops and repetition
7. Coding: decisions and conditions
8. Build a web page with HTML
9. Data and privacy
10. Artificial intelligence literacy
11. Plan a technology project
12. Present your final project

## Technology

- HTML
- CSS
- JavaScript
- Browser localStorage for on-device learning progress

## Run it

Open `index.html` in a modern browser, or serve this folder with any static web server. No package installation or API key is required for the self-guided demo.

## Important scope notes

This repository provides a **static, self-guided frontend demonstration** with an optional external AI Tutor connection. It does not provide production student accounts, cloud-synchronised progress, an admin dashboard, teacher analytics or a production learning-management backend. Progress and journal reflections are stored in the current browser only. The AI Tutor depends on the separately deployed Cloudflare Worker and Gemini service; do not claim it is live unless a real question has been answered successfully in the deployed site.

These capabilities can be added in a later backend phase. Do not describe them as currently working unless they are implemented and tested.

## Deployment

The site is static and can be hosted with GitHub Pages or another static hosting provider. To publish with GitHub Pages, open the repository's **Settings → Pages** and select **GitHub Actions** as the build and deployment source. The workflow in `.github/workflows/pages.yml` publishes the repository root.

## Development and AI-use disclosure

The TechRise Academy concept and earlier design work pre-date this repository's current commits. The project creator should accurately disclose what existed before the Cosmo Hacks build period and which changes were made during the event. AI-assisted tools were used for planning, coding guidance and troubleshooting; the creator should be able to explain the code and decisions.

## Mission

We believe where a young person lives should not determine what they can learn or build. TechRise Academy aims to make technology learning more approachable through a clear, structured beginner journey.


## Secure AI tutor (Cloudflare Worker + Gemini)

The public GitHub Pages website must never contain a Gemini API key. The `worker/` folder contains a Cloudflare Worker that proxies tutor requests to Gemini using a server-side secret.

### Deploy the AI service

1. Create a Cloudflare account and open **Workers & Pages**.
2. Create a Worker named `techrise-ai-tutor`.
3. Deploy the contents of `worker/src/index.js` as the Worker entry point (or connect this repository and set the Worker root directory to `worker`).
4. In the Worker settings, add a **secret** named `GEMINI_API_KEY` and paste your Gemini API key there. Never put this key in GitHub, `index.html`, screenshots, or chat.
5. Keep the variable `GEMINI_MODEL` set to `gemini-3.8-flash` (or choose a model available to your Gemini API project).
6. Copy the deployed Worker URL. In `index.html`, replace `https://YOUR-WORKER-NAME.YOUR-SUBDOMAIN.workers.dev` in `TUTOR_API_URL` with that exact URL.
7. Commit the updated `index.html`. GitHub Actions will publish the new page.

### AI tutor behaviour and privacy

- The Worker only accepts requests from the TechRise GitHub Pages origin.
- The API key is read from a Cloudflare Worker secret and is never sent to the browser.
- The tutor receives the selected week/day title and the current lesson guide as context.
- Lesson conversations and day-completion progress are stored in the student's current browser only. They are not cloud accounts or cross-device memory.
- The Worker does not persist student conversations. Avoid entering sensitive personal information.
- Configure Cloudflare rate limiting and review Gemini usage/billing limits before sharing the public demo widely.

### Current learning-demo scope

The site contains 12 weekly topics and 84 day-specific learning guides, practical activities and reflection prompts. Learner reflections and completion status are saved locally in the browser. The daily reflection is a self-check, not a teacher-graded or independently verified assessment. The content is a beginner learning guide, not a substitute for a qualified teacher. Completion is currently recorded in local browser storage and is not a proctored or high-stakes assessment.
