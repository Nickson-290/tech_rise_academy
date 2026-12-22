# TechRise Academy

A beginner-focused technology learning website designed to guide young people through a structured 12-week introduction to digital skills.

## Project overview

TechRise Academy aims to make technology learning more approachable for beginners. The curriculum covers computer fundamentals, online safety, file and folder management, the internet, programming concepts, HTML, data privacy, AI literacy, project planning and a final project presentation.

## Technologies

- HTML
- CSS
- JavaScript

The main frontend is in `index.html`. The page includes responsive styling, the 12-week curriculum structure, lesson navigation, and the student sign-in interface.

## Run the frontend

1. Download or clone this repository.
2. Open `index.html` in a modern browser.

Some hosted-browser features require additional configuration described below.

## Configuration and current limitations

- The Supabase project URL and publishable/anon key in `index.html` are placeholders. Replace them with your own project URL and **publishable/anon key** to enable Supabase authentication. Never put a Supabase secret/service-role key in browser code or commit it to GitHub.
- The lesson chat sends requests to `/api/tutor`. That server endpoint is not included in this repository, so the live tutor conversation will not work from this static frontend alone.
- The repository currently contains the frontend source; it does not claim that a production backend, cloud progress sync, or live AI tutor is deployed.

## Development note

This project builds on an earlier TechRise Academy concept and frontend work. The hackathon submission should clearly distinguish the earlier work from the changes actually completed during the Cosmo Hacks build period. Review the Git commit history and describe the work accurately in the Devpost submission.

## AI-use disclosure

AI-assisted tools were used for parts of planning, coding guidance and troubleshooting. The project creator reviewed and adapted suggestions and should be prepared to explain the submitted code and implementation decisions.

## Project purpose

TechRise Academy's mission is to help young people access a clear starting point for technology education, regardless of where they live.
