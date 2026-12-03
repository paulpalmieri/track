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
- Dates are calendar days in **Europe/Paris** (hardcoded in the app), `YYYY-MM-DD`. Resolve "today"/"yesterday"
  yourself in Paris time and state the date you used in your reply.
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

Waist works the same way: `POST /api/v1/waist` with `{"date":"…","cm":84.5}` or `{"entries":[…]}`.

### Log cigarettes, pints, coffee

`kind` is `"cigarette"`, `"pint"` or `"coffee"`. Each event is one item; `count` adds several at once.
`time` (`"HH:MM"`, optional) is Paris time, or send `at` as an ISO-8601 timestamp with offset instead of `date`/`time`.

```bash
# "3 pints last night around 9pm"
curl -s -X POST "$TRACK_URL/api/v1/events" -H "Content-Type: application/json" \
  -d '{"kind":"pint","date":"2026-12-02","time":"21:00","count":3}'
```

Bulk: `{"events":[{…},{…}]}`. Limits: `PUT /api/v1/limits` with `{"kind":"cigarette","period":"day","max":10}`
(`max: null` removes it).

### Log mood / energy (1–5, upsert per date, partial updates keep the other field)

```bash
curl -s -X POST "$TRACK_URL/api/v1/mood" -H "Content-Type: application/json" \
  -d '{"date":"2026-12-03","mood":4,"energy":3,"note":"optional"}'
```

Scale: mood 1 Awful · 2 Bad · 3 Okay · 4 Good · 5 Great; energy 1 Drained · 2 Low · 3 Okay · 4 Good · 5 Energized.

### All endpoints

| Method | Path | Notes |
|---|---|---|
| GET | `/api/v1/summary` | today, timeZone, exercises, last 10 workouts, recent weights/waists/moods, counters (today, week, limit) |
| GET | `/api/v1/workouts?from=&to=&limit=&offset=` | newest first |
| POST | `/api/v1/workouts` | one workout, or `{workouts:[…]}` |
| GET / PUT / DELETE | `/api/v1/workouts/:id` | PUT replaces date, note and all sets |
| GET | `/api/v1/weight?from=&to=` | oldest first |
| POST | `/api/v1/weight` | `{date,kg}` or `{entries:[…]}`, upsert |
| DELETE | `/api/v1/weight/:date` | |
| GET | `/api/v1/exercises?archived=1` | with best set, sessions, last date |
| POST | `/api/v1/exercises` | `{name, kind}`, returns existing if name matches |
| GET / PATCH / DELETE | `/api/v1/exercises/:id` | GET includes full history; PATCH `{name?, archived?}`; DELETE only if unused |
| GET | `/api/v1/events?kind=&from=&to=&limit=` | newest first; add `daily=1` (with kind, from, to) for per-day counts |
| POST | `/api/v1/events` | `{kind, date, time?, count?}` or `{kind, at, count?}`, or `{events:[…]}` |
| DELETE | `/api/v1/events/:id` | one event (one cigarette/pint/coffee) |
| GET / PUT | `/api/v1/limits` | PUT `{kind, period: "day"\|"week", max \| null}` |
| GET | `/api/v1/mood?from=&to=` | |
| POST | `/api/v1/mood` | `{date, mood?, energy?, note?}`, upsert |
| DELETE | `/api/v1/mood/:date` | |
| GET | `/api/v1/waist?from=&to=` | oldest first |
| POST | `/api/v1/waist` | `{date,cm}` or `{entries:[…]}`, upsert |
| DELETE | `/api/v1/waist/:date` | |

Errors come back as `{"error": "..."}` with 400/401/404/409.

Before a destructive call (DELETE, PUT), show the owner what will change and confirm.

## Development conventions

- Next.js 16 with Cache Components: read `node_modules/next/dist/docs/` before using unfamiliar APIs.
  No loading skeletons: `app/(app)/layout.tsx` sets `export const instant = false`, so pages await their data and
  render complete. Each tab and `stats/[id]` has a header-only `loading.tsx` (route groups `(today)` and
  `stats/(list)` keep it off sub-pages) so navigating shows the new header at once instead of the old page. Tabs
  and Stats rows are fully prefetched (`prefetch`, Partial Prefetching off) and kept 5 min (`staleTimes` in
  `next.config.ts`); `RefreshIfStale` refreshes a page shown from a cache older than 30s in the background. Page transitions: wrap pages in `<PageTransition>` and tag links with
  `transitionTypes` (`nav-forward`, `nav-back`); tab switches are not animated. React starts a view transition on
  every page mount, and a named element can't be tapped during one, so the tab bar gets its `view-transition-name`
  only during `nav-forward`/`nav-back` (see `app/globals.css`), and `TabBar` catches taps on it during a slide.
  Use `getToday()` from `lib/request.ts` for "today" (it calls `io()`); the time zone is `TIME_ZONE` in `lib/dates.ts`.
- Mobile first (used as a home-screen PWA): one `max-w-xl` column, `TopBar` per page, bottom `TabBar` (Today, Stats, Settings).
  Trackers are listed in `lib/trackers.ts`; which ones show on Today is a setting (`settings` table, key `today`).
- UI follows GitHub Primer: color tokens in `app/globals.css` (light + dark), `.btn`, `.box`, `.input` classes.
- Schema change: edit `lib/db/schema.ts` → `npm run db:generate` → commit `drizzle/*.sql`.
- Checks: `npm run typecheck`, `npm run lint`, `npm run build`.
