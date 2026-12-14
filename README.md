# Daylight — AI Daily Activity Planner

A responsive React and TypeScript planner for modern daily life. It pairs small focus steps with comfortable movement and restorative breaks. The current weekly plan is refreshed by a private Zapier workflow that uses AI and commits the new activity ideas to this public repository.

## Run locally

Install Node.js 20.19 or newer, then run:

npm install
npm run dev

Open the local address printed by Vite. Build the production bundle with npm run build.

## How it works

- React and TypeScript power the planner interface.
- The seven-day plan lives in src/data/weeklyActivity.json.
- Weekly check-ins are saved in this browser only.
- The Zapier workflow creates a new AI-generated plan once per week, at a random day and time, and commits it to GitHub.
- Ideas are optional and are not medical or fitness advice. Choose comfortable activities and adapt or skip anything that does not suit you.