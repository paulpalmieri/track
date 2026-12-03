@AGENTS.md

# track: notes for Claude Code

Single-user fitness tracker (see README.md). The owner sometimes asks Claude Code to add or fix data
("log yesterday: 3×20 push-ups, plank 90s and 60s", "I weighed 77.4 this morning").
**Use the JSON API for that. Never write to the database directly.**

## Talking to the API

- Base URL (`$TRACK_URL` below): `https://track-eight-flax.vercel.app`. Use it for API calls even once the
  custom domain `tracker.paulpalmieri.com` is live, since that's the host the cloud credential is saved for.
  Check it's up with `GET /api/health` (public).
- Auth: `Authorization: Bearer <API_TOKEN>`. In Claude Code cloud sessions (environment "track") the token is a
  network secret for that host, so the proxy injects the header: send requests **without** an Authorization
  header. Elsewhere, use `$TRACK_API_TOKEN` if it is set. Never print, log or commit the token.
  If calls return 401, the secret is missing: ask the owner to add it rather than asking for the token in chat.
- Dates are the owner's **local calendar day**, `YYYY-MM-DD`. Resolve "today"/"yesterday" yourself
  and state the date you used in your reply.
- Start with `GET /api/v1/summary` to see existing exercise names and recent entries, so you reuse
  names instead of creating near-duplicates ("Pushups" vs "Push-ups").

```bash
TRACK_URL=https://track-eight-flax.vercel.app
curl -s "$TRACK_URL/api/v1/summary"
```

### Log a workout

Exercises are matched by name (case-insensitive) and created if new. `kind` only matters when
creating: `"reps"` (default) or `"time"`. Set values: reps as integers; time as seconds or
`"m:ss"` / `"90s"` / `"2m"`.

```bash
curl -s -X POST "$TRACK_URL/api/v1/workouts" -H "Content-Type: application/json" \
  -d '{"date":"2026-12-02","note":"optional","exercises":[
        {"name":"Push-ups","sets":[20,20,18]},
        {"name":"Plank","kind":"time","sets":["1:30",60]}]}'
```

Bulk import: `{"workouts":[{...},{...}]}` in the same endpoint.

### Log body weight (kg, upsert per date)

```bash
curl -s -X POST "$TRACK_URL/api/v1/weight" -H "Content-Type: application/json" \
  -d '{"date":"2026-12-03","kg":77.4}'
```

Bulk: `{"entries":[{"date":"…","kg":…}, …]}`.

### All endpoints

| Method | Path | Notes |
|---|---|---|
| GET | `/api/v1/summary` | exercises + last 10 workouts + last 14 weights |
| GET | `/api/v1/workouts?from=&to=&limit=&offset=` | newest first |
| POST | `/api/v1/workouts` | one workout, or `{workouts:[…]}` |
| GET / PUT / DELETE | `/api/v1/workouts/:id` | PUT replaces date, note and all sets |
| GET | `/api/v1/weight?from=&to=` | oldest first |
| POST | `/api/v1/weight` | `{date,kg}` or `{entries:[…]}`, upsert |
| DELETE | `/api/v1/weight/:date` | |
| GET | `/api/v1/exercises?archived=1` | with best set, sessions, last date |
| POST | `/api/v1/exercises` | `{name, kind}`, returns existing if name matches |
| GET / PATCH / DELETE | `/api/v1/exercises/:id` | GET includes full history; PATCH `{name?, archived?}`; DELETE only if unused |

Errors come back as `{"error": "..."}` with 400/401/404/409.

Before a destructive call (DELETE, PUT), show the owner what will change and confirm.

## Development conventions

- Next.js 16 with Cache Components: read `node_modules/next/dist/docs/` before using unfamiliar APIs.
  Pages render a static shell; anything reading the DB, cookies or params sits behind `<Suspense>`.
  Use `getToday()` from `lib/request.ts` for "today" (it calls `io()` and uses the browser's timezone cookie).
- UI follows GitHub Primer: color tokens in `app/globals.css` (light + dark), `.btn`, `.box`, `.input` classes.
- Schema change: edit `lib/db/schema.ts` → `npm run db:generate` → commit `drizzle/*.sql`.
- Checks: `npm run typecheck`, `npm run lint`, `npm run build`.
