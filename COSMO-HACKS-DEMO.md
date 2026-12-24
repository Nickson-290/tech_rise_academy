# TechRise Academy — Cosmo Hacks Final Demo Guide

**Target recording length:** 2 minutes 40 seconds to 2 minutes 55 seconds.
**Important:** State your actual competition division in the opening sentence. Replace bracketed text. Demonstrate only what you have personally tested on the deployed site.

## Final 2–3 minute spoken script

### 0:00–0:15 — Opening

“Hello, I'm [your name], competing in the [Middle/High or College+] division. My project is TechRise Academy — a beginner-friendly learning platform that helps young people move from consuming technology to understanding it, building with it and applying it to real problems.”

### 0:15–0:40 — The problem and solution

“Technology can feel difficult to enter when a beginner has no clear starting point, no guided practice and no way to turn lessons into something useful. TechRise responds with a structured 12-week journey: 84 daily learning sessions, practical activities and reflection prompts. The goal is not just to finish lessons — it is to build confidence by making things.”

### 0:40–1:10 — Show the learning journey

“Here are the 12 learning themes, from computer basics and online safety to coding, HTML, data privacy, AI literacy and presenting a final project. I'll open a lesson to show its learning point, practical activity and reflection. Learners can record their progress in the browser as they work through the programme.”

**On screen:** Open one real daily lesson. Show its explanation, activity and reflection prompt. Do not imply that local progress automatically follows the learner to another device.

### 1:10–1:40 — Prove that learners can build

“TechRise includes an Interactive Learning Lab. A learner can choose a starter project, edit HTML, CSS and JavaScript, run the result in a live preview and download a standalone HTML file. This makes the connection between learning a concept and seeing it work immediately.”

**On screen:** Open the profile-card starter. Change a visible heading in the HTML editor, run the preview, then show the task checklist. If time permits, switch to the mini quiz and click its working button.

Before recording, optionally open `skills-check.html` and show the baseline/follow-up comparison only if you have completed both checks yourself. Explain that it is informal, unvalidated, repeats the same questions and is not independent proof of learning. Do not invent scores or present sample results as student outcomes. If both checks have not been completed, describe the feature without showing results.\n\n### 1:40–2:05 — Connect learning to community needs

“The Community Challenge takes the next step. Learners identify a problem around them, describe who it affects, plan a solution, choose features, think through testing and decide how they could measure impact. It also creates a presentation outline and lets learners export their plan.”

**On screen:** Open community-challenge.html. Show the problem, intended users, solution, testing and impact fields. Explain that the plan is stored in the current browser and can be exported.

### 2:05–2:30 — Share work responsibly

“TechRise also has a student project showcase backed by Supabase. Students can submit projects under a nickname, manage their own work and report unsafe content. New and edited submissions go into moderation; only approved work is public. A restricted moderator console supports review and private, self-reported learning check-ins.”

**On screen:** Open project-showcase.html and show the public gallery or submission interface. If the gallery is empty, say it is waiting for real student submissions — do not create fake learner projects or claim a community that does not exist. Do not rely on email sign-in during the recording unless you have tested delivery and redirect from the production GitHub Pages URL.

### 2:30–2:55 — Technology, honesty and close

“The platform uses HTML, CSS and JavaScript for the learning experience, Supabase for the moderated student project community, and includes a private before-and-after Digital Skills Check. That check is informal and not a validated assessment. Learning progress and lesson reflections remain in the learner's browser; they are not cloud-synchronised. Email sign-in depends on production SMTP setup, and I will only demonstrate the AI Tutor if the live connection is verified. TechRise is built around one idea: learn something, build something, and use it to help someone. Thank you.”

## Real beginner testing (before recording)

Invite a small group of genuine beginners to try the public site. For anyone under 18, ask a parent or guardian to review and agree before feedback is submitted. Ask each tester to complete one lesson, edit the Coding Lab profile-card starter and run the preview, then submit the anonymous [Learner Pilot](learner-pilot.html) form if they choose. Do not collect names, school names, emails or phone numbers in the feedback. Do not coach testers toward positive answers. Record only the actual response count and real observations. The moderator dashboard keeps feedback private; quote a comment publicly only when its separate anonymous-quote permission is true. If no one has tested the site yet, say so—never invent participants, quotes or results.

## Recording run-of-show

- [ ] Record in a quiet, well-lit place; capture the actual browser at readable zoom.
- [ ] Start by stating the correct division.
- [ ] Use the production GitHub Pages URL, not an editor preview.
- [ ] Keep the whole recording between 2 and 3 minutes.
- [ ] Show one lesson, the Coding Lab live preview, the Community Challenge and the Project Showcase.
- [ ] If a real AI Tutor answer has not been tested on the production URL, do not demonstrate it or claim it is live.
- [ ] If student sign-in email delivery is still rate-limited, skip the sign-in flow and explain the moderation design without claiming a successful live login.
- [ ] Do not invent learners, submissions, survey results, impact statistics, feedback or workshop attendance.
- [ ] Do not show email addresses, private student records, Supabase credentials, SMTP passwords or API keys.
- [ ] Check the final video is publicly viewable by judges using the submitted link.
- [ ] Confirm the public GitHub repository reflects the same version shown in the recording.

## What to say if judges ask about limitations

**Is progress cloud-synchronised?**
“Not yet. Lesson completion and reflections are stored in the current browser. The shared student project area uses Supabase, but that is separate from the local lesson-progress journal.”

**Is the AI Tutor live?**
“It is designed to call Gemini through a server-side Worker so the API key is not exposed in the browser. I only claim it is live if I can show a successful answer from the production website.”

**How do you protect student work?**
“Students are asked to use nicknames and avoid publishing private information. Project submissions are moderated before public display, and students can report unsafe content. The moderator role uses trusted Supabase app metadata, not a student-editable profile field.”

**How do you measure impact?**
“The platform includes optional self-reported learner check-ins, but those are not independent proof of learning outcomes. The next evaluation step is consent-based learner testing with practical before-and-after tasks and documented feedback.”

**What makes this different from a video course?**
“TechRise links a structured beginner curriculum to immediate coding practice and a path for applying skills to local problems, rather than treating learning as passive content consumption.”

## Eligibility and AI-use disclosure

The project creator must accurately disclose which concept, design or code existed before the official Cosmo Hacks build window and which changes were made during the event. Do not rewrite commit history or imply that earlier work was created during the hackathon. AI-assisted tools were used for planning, coding guidance and troubleshooting; be ready to explain the code, review decisions and limitations. Complete and document workshop attendance personally if claiming any workshop bonus.

## Final pre-recording checks

1. Open the actual GitHub Pages production URL and verify the home page, lesson navigation, Coding Lab and all linked pages.
2. Test the Coding Lab profile-card edit, live preview, task checklist and download.
3. Test Community Challenge save and JSON export.
4. Confirm the Project Showcase page loads and accurately describe whether there are real approved projects.
5. Test a student magic link and moderator sign-in only after Supabase Redirect URLs include the exact GitHub Pages page URLs and email delivery works.
6. Test the AI Tutor from the production domain. If it fails, omit the live demo and disclose the limitation.
7. Confirm the video link, GitHub repository and Devpost project description all match the same build.