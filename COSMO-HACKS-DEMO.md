# TechRise Academy — Cosmo Hacks Demo Guide

Use this as a rehearsal script for a 2–3 minute project demonstration. Replace bracketed text with accurate details. Do not claim a feature works unless you have tested it on the deployed site.

## 0:00–0:15 — Introduce the project

"Hello, I'm [your name], and I'm competing in the [Middle/High or College+] division. This is TechRise Academy. It is a beginner-friendly technology learning platform designed to help young people move from learning digital concepts to building a useful project."

## 0:15–0:40 — Explain the problem

"Many beginners want to learn technology but do not know where to start, and learning can feel disconnected from problems in everyday life. TechRise gives learners a structured 12-week path with daily learning guides, practical activities and reflection prompts."

Use a real example or observation if you have one. Do not invent survey results or claim community impact you have not measured.

## 0:40–1:20 — Demonstrate the learning journey

"Here is the 12-week curriculum. I can open a week, choose a day, read the learning point, try the activity and write a reflection. My progress and journal are saved in this browser."

Demonstrate one actual daily lesson and save a short reflection. Explain that progress is currently stored locally, not in a student cloud account.

## 1:20–2:00 — Demonstrate the Community Challenge

"The Community Challenge helps learners apply what they learn. They describe a school or community problem, identify who it affects, plan a digital solution, record how they will test it and decide how to measure impact."

Open the project workspace. Show the problem, user, solution, testing and impact fields, then show the self-review rubric and presentation outline. If you have a real prototype, demonstrate one feature that works.

## 2:00–2:25 — Explain the AI Tutor and technical choices

"The optional AI Tutor sends the selected lesson context to a separate server-side Worker, which calls Gemini. The API key is kept on the server, not in the public website. The AI Tutor still depends on the separately deployed Worker and a working Gemini API connection."

Only demonstrate a live AI answer if you have personally tested it on the deployed website. Otherwise, explain the design and state that the live integration still needs deployment or verification.

## 2:25–2:50 — Impact, limitations and close

"TechRise aims to make technology learning more accessible and help students create solutions for problems around them. Today, learning progress and project plans are saved in the current browser. Student accounts, teacher dashboards and cloud syncing are not implemented yet. My next step is to test the experience with learners and improve it using their feedback. Thank you."

## Final recording checklist

- [ ] Keep the video between 2 and 3 minutes.
- [ ] State the correct competition division near the beginning.
- [ ] Show the actual website, not only slides.
- [ ] Demonstrate the learning journey and Community Challenge.
- [ ] Open the Interactive Learning Lab, edit a short HTML heading, run the preview and show the task checklist.
- [ ] If time allows, switch to the mini quiz starter and demonstrate its button interaction.
- [ ] Show a real working prototype feature if available.
- [ ] Explain the technology and the role of AI tools honestly.
- [ ] State limitations clearly; do not present planned features as completed.
- [ ] Do not show passwords, API keys, private student data or personal contact details.
- [ ] Confirm the video is viewable by judges using the submitted link.
- [ ] Confirm the public GitHub repository contains the final code.

## Eligibility and disclosure reminder

The project creator must accurately describe any concept, design or code that existed before the official build period and distinguish it from work completed during the event. Do not rewrite commit history or imply that earlier work was created during the hackathon. Disclose AI assistance as required by the event rules and be prepared to explain the code.

Workshop attendance or bonus-credit requirements must be completed and documented by the participant according to the official event instructions; this guide cannot claim attendance on anyone's behalf.


## Interactive Learning Lab demo

Show the profile-card starter. Change the heading in the HTML editor, run the preview, and use the task checker. Explain that HTML provides structure, CSS styles the page and JavaScript adds behaviour. If time allows, switch to the mini quiz and click its button in the preview. The preview runs in a sandboxed browser frame; saved code stays on the learner's device. Do not describe the starter checklist as AI grading or claim student outcomes without real test evidence.

## Student Project Showcase demo

Open `project-showcase.html`. Create a project entry with a clear problem, solution and features that genuinely work. Show the project gallery, edit/search options, then export a standalone portfolio HTML file. Explain that projects remain in the learner's browser until the learner exports and shares them; there is no shared cloud gallery or public submission database. Do not invent student projects, user counts, feedback or impact results. Only demonstrate a project you actually built and tested.
