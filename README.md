# track

Personal fitness tracker: bodyweight exercises (reps or timed holds) and body weight.
GitHub-style UI: activity grid, progression charts, no fluff.

**Stack:** Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS 4 · Drizzle ORM · Neon Postgres · Vercel.

## Features

- **Log workout** (`/log`): pick or create exercises; sets are prefilled from your last session; Enter adds a set. Drafts survive a page reload.
- **Overview** (`/`): weekly stats, 53-week activity grid (shade = sets per day), recent workouts, 90-day weight trend.
- **Exercises** (`/exercises/[id]`): personal best, best-set / total-volume chart, full history with PR markers.
- **Weight** (`/weight`): one entry per day, 7-day moving average, range filters.
- **JSON API** (`/api/v1`): bearer-token API so data can also be added from scripts or Claude Code (see `CLAUDE.md`).

## Deploy on Vercel

1. Import this repo in Vercel.
2. **Storage → Create Database → Neon** and connect it to the project. This sets `DATABASE_URL` (and `DATABASE_URL_UNPOOLED`).
3. **Settings → Environment Variables**, add:
   - `APP_PASSWORD`: password for the web UI.
   - `API_TOKEN`: long random string for the API (`openssl rand -hex 32`).
   - `APP_TIMEZONE` (optional): e.g. `Europe/Paris`, only used until your browser reports its timezone.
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
app/(app)/        pages behind the login (overview, log, workouts, exercises, weight)
app/api/v1/       JSON API (bearer token)
app/actions.ts    server actions used by the UI
components/       UI (activity grid, line chart, workout form, …)
lib/db/           Drizzle schema + client (Neon HTTP driver in prod, postgres.js locally)
lib/queries.ts    reads · lib/mutations.ts writes · lib/validation.ts zod schemas
proxy.ts          redirects to /login without a valid session cookie
```
