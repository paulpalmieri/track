# track

Personal tracker: bodyweight exercises (reps or timed holds), body weight and waist, cigarettes, pints, coffee, mood and energy.
GitHub-style UI: activity grid, progression charts, no fluff.

**Stack:** Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS 4 · Drizzle ORM · Neon Postgres · Vercel.

## Features

Mobile first, meant to be installed on the home screen (iOS: Safari → Share → Add to Home Screen; Android: Install app).

- **Today** (`/`): one tile per tracker. Tap Cigarettes / Coffee / Pints to count one (Undo in the toast); Workout opens the
  workout form; Weight, Waist and Mood open a small sheet. Below, every entry of the day with a delete button.
  Go back through days with the arrows, or tap the date to pick one.
- **Stats** (`/stats`): one row per tracker with a 14-day sparkline, then a detail page each: per-day/week bars and
  time of day for counters, activity grid, recent workouts and exercises, weight/waist trends, mood history.
- **Settings** (`/settings`): choose which trackers appear on Today (default: cigarettes, coffee, workout), optional limits.
- **JSON API** (`/api/v1`): bearer-token API so data can also be added from scripts or Claude Code (see `CLAUDE.md`).

All dates and times are in Europe/Paris (`TIME_ZONE` in `lib/dates.ts`).

## Deploy on Vercel

1. Import this repo in Vercel.
2. **Storage → Create Database → Neon** and connect it to the project. This sets `DATABASE_URL` (and `DATABASE_URL_UNPOOLED`).
3. **Settings → Environment Variables**, add:
   - `APP_PASSWORD`: password for the web UI.
   - `API_TOKEN`: long random string for the API (`openssl rand -hex 32`).
4. Deploy. Migrations in `drizzle/` run automatically before `next build`.

## Local development

```bash
cp .env.example .env.local   # fill in DATABASE_URL (any Postgres), APP_PASSWORD, API_TOKEN
npm install
npm run db:migrate
npm run dev
```

Optional demo data (local only): `API_TOKEN=... node scripts/seed-demo.mjs`

## Changing the schema

Edit `lib/db/schema.ts`, then `npm run db:generate` and commit the new SQL file in `drizzle/`. It is applied on the next deploy.

## Project layout

```
app/(app)/        pages behind the login (today, stats, settings, log, workouts, exercises)
app/api/v1/       JSON API (bearer token)
app/actions.ts    server actions used by the UI
components/       UI (activity grid, line chart, workout form, …)
lib/trackers.ts   tracker registry (cigarette, coffee, workout, pint, weight, waist, mood)
lib/db/           Drizzle schema + client (Neon HTTP driver in prod, postgres.js locally)
lib/queries.ts    reads · lib/mutations.ts writes · lib/validation.ts zod schemas
proxy.ts          redirects to /login without a valid session cookie
```
