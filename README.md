# TechRise Academy

**Learn Technology. Build Your Future.**

TechRise Academy is a beginner-focused technology learning website designed to help young people find a clear starting point and build confidence with digital skills.

## What works

- Responsive landing page and project mission.
- A structured 12-week beginner curriculum.
- 84 daily learning guides with day-specific teaching points, practical activities and reflection prompts.
- A student learning journal that saves written reflections locally and requires a response before marking a day complete.
- A Community Challenge workspace to define a school/community problem, plan a prototype, document user feedback and impact, and prepare a presentation outline.
- A project plan export so students can back up or share their project outline as a JSON file.
- An AI Tutor interface that sends the selected daily lesson context to a secure Cloudflare Worker when the service is available.
- Local completion tracking, daily written reflections and Community Challenge project plans saved in the visitor's browser.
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

## Email delivery

TechRise includes branded Supabase Auth email templates and a setup guide for connecting Brevo's free transactional SMTP tier. See [EMAIL-DELIVERY-SETUP.md](EMAIL-DELIVERY-SETUP.md). A project-owned sending domain and verified SMTP credentials are required before public student email delivery can be enabled. Never commit SMTP credentials to this repository.

## Deployment

The site is a static website. The current hosting choice is Netlify, connected to this GitHub repository. Netlify should publish the repository root (.) with no build command. Each push to main should trigger a Netlify production deploy when the Git connection is active. Verify the production deploy in Netlify before sharing the URL. The legacy GitHub Pages workflow remains in the repository but is not the chosen production host.

## Development and AI-use disclosure

The TechRise Academy concept and earlier design work pre-date this repository's current commits. The project creator should accurately disclose what existed before the Cosmo Hacks build period and which changes were made during the event. AI-assisted tools were used for planning, coding guidance and troubleshooting; the creator should be able to explain the code and decisions.

## Competition demo preparation

See [COSMO-HACKS-DEMO.md](COSMO-HACKS-DEMO.md) for a 2–3 minute demonstration script, recording checklist and honest AI/prior-work disclosure reminders. The participant must complete and document any workshop attendance personally.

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

- The Worker accepts the legacy GitHub Pages origin and HTTPS Netlify site origins (*.netlify.app) so the frontend can move without hard-coding a generated Netlify subdomain. Requests without an Origin header are not blocked by CORS checks; CORS is not authentication or abuse protection.
- The API key is read from a Cloudflare Worker secret and is never sent to the browser.
- The tutor receives the selected week/day title and the current lesson guide as context.
- Lesson conversations and day-completion progress are stored in the student's current browser only. They are not cloud accounts or cross-device memory.
- The Worker does not persist student conversations. Avoid entering sensitive personal information.
- Configure Cloudflare rate limiting and review Gemini usage/billing limits before sharing the public demo widely. The endpoint is not an authenticated student account service, so origin checks alone cannot prevent scripted or direct API requests.

### Current learning-demo scope

The site contains 12 weekly topics and 84 day-specific learning guides, practical activities and reflection prompts. Learner reflections and completion status are saved locally in the browser. The daily reflection is a self-check, not a teacher-graded or independently verified assessment. The content is a beginner learning guide, not a substitute for a qualified teacher. Completion is currently recorded in local browser storage and is not a proctored or high-stakes assessment.


## Community Challenge

Open `community-challenge.html` from the home page to plan a practical student project. The workspace guides learners through the problem, intended users, evidence, solution, essential features, technology choices, testing plan and impact measure. It generates a presentation outline and exports the project plan as JSON. Project details are saved in the current browser only; export a copy to move the work to another device. The challenge does not collect or submit personal information, and students should not enter sensitive details.

## Quality checks

The GitHub Actions validation workflow checks the inline JavaScript syntax in the home page and verifies that the Community Challenge page contains its expected form controls. The Pages workflow publishes the static site separately.


## Interactive Learning Lab

The home page includes a client-side coding lab with three starter projects: a personal profile card, a school notice board and a mini knowledge quiz. Learners can edit HTML, CSS and JavaScript, run a live preview inside a sandboxed iframe, complete simple structural checks, save code in local browser storage and download a standalone HTML project. The lab does not execute code on the server or upload student code. Its checks are beginner task prompts, not a security audit or formal grading system.


## Student Project Showcase

Open `project-showcase.html` to explore the shared student project gallery. The current backend uses the dedicated TechRise Supabase project (separate from MTunez) and includes:
- Email magic-link sign-in; email addresses are not shown publicly.
- Student-owned project submissions and a private view of each student's own submissions.
- Public discovery of approved projects, with search and category filters.
- A moderation queue state: every new submission and every edit returns to `pending_review`; only a trusted moderator whose Supabase app_metadata role passes the database Row Level Security policies can approve or feature a project.
- Project reporting for privacy, inappropriate content, copyright, misleading claims and unsafe/broken links.
- Row Level Security: anonymous visitors can read only approved projects; signed-in students can manage only their own submissions; report records are private to the reporter and moderators.

The local portfolio and JSON/HTML export tools remain available as optional backups. Use a nickname or team name, never publish private contact details, and get permission before sharing other people's work. The database does not verify project claims or guarantee that external demo links are safe.

### Moderator console and learner impact

- Open `moderator.html` for the restricted staff console. It provides a project review queue, approve / request changes / reject decisions, optional 0–100 review scores, private feedback, featured-project controls, safety-report handling, and cohort-level learning indicators.
- The console checks the signed-in user's trusted Supabase `app_metadata.techrise_role` claim. It does not trust student-editable profile metadata.
- To assign a moderator, a trusted project administrator must open **Supabase → Authentication → Users**, select the intended staff account, and set its **App Metadata** to include `{"techrise_role":"moderator"}`. Never set this in User Metadata. Have the moderator sign out and sign in again so the updated claim is present in their session.
- Student outcome check-ins are optional and private to the student and authorised moderators. They capture a 1–5 confidence baseline/current rating, lessons completed (out of 84), project completion, testing, estimated people reached, and a short reflection.
- Dashboard learning figures are explicitly labelled **self-reported**. Do not describe them as independently verified outcomes. For stronger evaluation, pair these records with consent-based pre/post practical tasks and documented feedback.

Migration: `supabase/migrations/202612230005_moderator_dashboard_and_learning_outcomes.sql`.


### Supabase setup for the live student community

The dedicated TechRise Supabase project is `supabase-copper-field` (project ref `pcwyvxomogqhjlqssaop`). The schema is tracked in `supabase/migrations/` and has been applied to that project. The student project, safety report and learner-outcome tables have Row Level Security enabled; the security advisor returned no findings at the last check.

Before inviting students to sign in:
1. In Supabase, open **Authentication → URL Configuration**.
2. Add both exact URLs to **Redirect URLs**: `https://nickson-290.github.io/tech_rise_academy/project-showcase.html` and `https://nickson-290.github.io/tech_rise_academy/moderator.html`. The student page and moderator console each complete sign-in on their own page.
3. Confirm email sign-in is enabled. For a real public launch, configure a custom SMTP provider and sensible rate limits rather than relying on the shared default email sender.
4. Review submissions before approving them. New and edited projects enter `pending_review`. In the Supabase Table Editor, inspect `student_projects` and set `moderation_status = approved`, `published_at = now()`, and (only when deserved) `is_featured = true` for work that passes review. For rejected work, set `moderation_status = rejected` and add a short `moderator_note`. These updates must be made by a trusted database operator; student sessions cannot self-publish or feature work. Do not expose a service-role key in this static site.

The frontend contains only the Supabase publishable key, which is designed for public clients; access is constrained by grants and RLS. The TechRise database is separate from MTunez.



### Publishing note

Every change merged into `main` is intended to publish through the GitHub Pages workflow. A successful validation run does not mean the public site has updated; confirm that the separate Pages deployment run completes successfully before sharing the new version.


## Netlify production checklist

- Netlify site ID supplied during setup: 6b2bf64d95adb6cb443269d3.
- Copy the public Netlify URL from the site overview; a site ID is not a public URL.
- netlify.toml sets the publish directory to the repository root and applies baseline security headers.
- After the first production deploy, add the exact Netlify page URLs to Supabase Auth Redirect URLs and test one student magic-link sign-in and one moderator sign-in. The project does not own a custom sending domain yet, so the default Supabase email sender may rate-limit sign-in attempts; do not invite a large cohort until custom SMTP is configured.
- The AI Tutor Worker is separate from the Netlify-hosted website. Its CORS update must also be deployed to the Worker before demonstrating the tutor from the Netlify domain.


## Presentation pack

The final pitch outline, five-slide structure, rubric alignment and likely judge questions are in [COSMO-HACKS-PRESENTATION.md](COSMO-HACKS-PRESENTATION.md).


## AI Tutor deployment

The AI Tutor Worker is deployed separately from the website. See [worker/DEPLOY.md](worker/DEPLOY.md) for one-time GitHub Actions secrets, automatic deployment and production verification. Never commit the Gemini API key.
