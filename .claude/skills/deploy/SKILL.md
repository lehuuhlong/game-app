---
name: deploy
description: Release checklist for the Game Portal's two deployables — the Next.js app on Vercel and the standalone Socket.io server (socket-server/) on Railway — covering environment variables (MONGODB_URI, NEXT_PUBLIC_SOCKET_URL, GAME_SESSION_SECRET, AUTH_SECRET, MATCH_RESULT_SECRET, REPLAY_MODE, Upstash rate-limit Redis, CLIENT_ORIGIN, PORT), deploy order for socket protocol changes, MongoDB index/field rollout, a preflight script, post-deploy smoke tests, reading Vercel build/runtime logs, and rollback. Use for "deploy", "release", "lên production", "đẩy lên Vercel", "Railway", "production bị lỗi sau khi deploy", "CORS socket", "env".
argument-hint: "[frontend | socket | both] [what changed]"
---

# Deploy the Game Portal

Target: $ARGUMENTS

Two services deploy independently:

| Service | Host | Source | Build → start | Health |
|---|---|---|---|---|
| Web app (Next.js 16, API routes, MongoDB) | Vercel | repo root | `next build` → serverless | `/` and any `/api/leaderboard?game=…` |
| Socket server (Express + Socket.io) | Railway | `socket-server/` (service root) | `npm run build` (`tsc` → `dist/`) → `npm start` (`node dist/server.js`) | `GET /health`, `/stats`, `/lobbies` |

Deploying is outward-facing: **confirm with the user before pushing to the production branch, promoting, or rolling back**, and follow the feature-branch + PR flow (never push straight to `main`).

## 1. Environment variables

| Variable | Service | Required | Notes |
|---|---|---|---|
| `MONGODB_URI` | Vercel | yes | `src/lib/mongodb.ts` throws at import without it (build fails too). Atlas network access must allow Vercel (0.0.0.0/0 or the Vercel egress range). Pool is capped at 10 per instance. |
| `NEXT_PUBLIC_SOCKET_URL` | Vercel | yes | Public `https://…` URL of the Railway service. **Inlined at build time** — changing it needs a redeploy, not just a restart. Falls back to `http://localhost:4000` (a production build without it silently breaks every multiplayer game and the live lobby strip). |
| `GAME_SESSION_SECRET` | Vercel | **yes (fail-closed)** | Root secret for run tokens (`src/lib/serverKeys.ts` derives per-purpose keys with HKDF). **Production throws without it**: every session, score, match and Wordle request fails with 500. Use a long random value. To rotate: move the old value to `GAME_SESSION_SECRET_PREVIOUS`, set the new one, and remove the previous one after the longest run age (7 days) so runs in progress keep working. |
| `GAME_SESSION_SECRET_PREVIOUS` | Vercel | rotation only | The pre-rotation value; tokens signed with it are still accepted. |
| `AUTH_SECRET` | Vercel | recommended | Root secret for the `gp_auth` sign-in cookie of PIN-protected accounts (`src/lib/authSession.ts`). Falls back to `GAME_SESSION_SECRET`. Rotate with `AUTH_SECRET_PREVIOUS` the same way (no one is signed out). Cookies signed with the raw secret before the v2 upgrade stay valid. |
| `AUTH_SECRET_PREVIOUS` | Vercel | rotation only | The pre-rotation `AUTH_SECRET`. |
| `REPLAY_MODE` | Vercel | optional | Server replay of seeded runs (`src/lib/replay`): `shadow` (default; mismatches only logged as `[replay] mismatch …`), `enforce` (mismatch → 400), `off`. Ship in `shadow`, read the runtime logs for a few days, then switch to `enforce`. |
| `ADMIN_USER_IDS` | Vercel | optional | Comma-separated MongoDB `_id`s of the admin accounts for `/admin` (ids, not names: a name can change hands). Each needs a PIN and its current sign-in cookie. Unset = nobody is an admin. The page shows replay mismatches and anti-cheat rejections per game (the `opsevents` collection, 30-day TTL), so read it before switching `REPLAY_MODE` to `enforce`. |
| `NEXT_PUBLIC_SITE_URL` | Vercel | recommended | Public origin (`https://<domain>`, no trailing slash) for `metadataBase`, Open Graph image URLs, `sitemap.xml` and `robots.txt` (`src/lib/siteUrl.ts`). Unset on Vercel = `VERCEL_PROJECT_PRODUCTION_URL` (the project's production domain), then the deployment URL. Inlined at build time. |
| `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` (or `KV_REST_API_URL` + `KV_REST_API_TOKEN`) | Vercel | **yes in production** | Shared rate-limit counters across serverless instances (`src/lib/rateLimit.ts`). Without them each instance counts in its own memory (limits are per instance, so PIN and score limits are far weaker) and `/api/health` answers `degraded`; a Redis error also falls back to memory. |
| `MATCH_RESULT_SECRET` | Vercel **and** Railway | yes | HMAC key the socket server signs every online match result with (Caro, Chess, Battleship, Word Chain, Monopoly, Billiards, Keystroke Comet duels) (`socket-server/core/matchSignature.ts`); `POST /api/matches` verifies it (`src/lib/duelSignature.ts`) before counting a match. Must be the **same value on both**: a mismatch makes every online match record fail with 403. Deploy the socket server and the web app together: an old client posts unsigned results (400). Unset = a built-in dev key (forgeable; the socket server logs a warning in production). |
| `CLIENT_ORIGIN` | Railway | yes | Origin of the web app (`https://<domain>`), or several separated by commas (production plus a stable preview/staging domain). Each is matched exactly (scheme, `www`); a trailing slash is ignored. Per-commit Vercel preview URLs change every deploy, so list only stable ones. |
| `SHUTDOWN_GRACE_MS` | Railway | optional | How long matches in progress may run on after SIGTERM before the server exits (default `25000`); a match still running then is cancelled, not forfeited. Railway sends SIGKILL `RAILWAY_DEPLOYMENT_DRAINING_SECONDS` after SIGTERM and that **defaults to 0**, so set it (e.g. `30`) and keep this a few seconds below it, or the grace period never happens. |
| `PORT` | Railway | auto | Railway injects it; default 4000 locally. |
| `NODE_ENV` | both | auto | `production` turns on the duplicate-username check in `api/matches`. |

Never print secret values; check presence only (`vercel env ls`, Railway dashboard, or the preflight script below).

## 2. Preflight (run before every release)

```bash
python3 .claude/skills/deploy/scripts/preflight.py            # add --base origin/main to compare against another ref
```

It checks: every `process.env.X` used in `src/` and `socket-server/` is documented in `.env.example` or this skill; `.env.local` has the required names (values never printed); socket types are mirrored; git state (branch, uncommitted files, ahead/behind); which deployables the diff touches; stray `localhost` URLs outside the known fallbacks. Then run the `verify-game` gate:

```bash
npx tsc --noEmit
cd socket-server && npx tsc --noEmit && npm run build && cd ..   # same build Railway runs
npm run build                                                    # not while `npm run dev` is running
```

## 3. Deploy order

- **Frontend-only change** (UI, new solo game, API route): merge → Vercel builds `main` automatically. No socket deploy needed.
- **Socket-only change** (server rules, timers): deploy Railway. A restart **drops every in-memory room**, so pick a quiet moment; players in a match see `player_left` / reconnect failures.
- **Protocol change** (new events, renamed payload fields, new `GameType`): ship it backward compatible —
  1. deploy the **socket server first**, accepting both old and new payloads;
  2. deploy the **web app** that emits the new ones;
  3. remove the old handling in a later release.
  Mirror `socket-server/types.ts` ⇄ `src/types/socket.ts` in the same PR (preflight checks it).
- **New multiplayer game**: socket server (module registered in `games/index.ts`) before the web app, otherwise `join_room` with the new `gameType` fails.

## 4. Database changes

- New `User` stat fields have `default: 0`; old documents read them as `undefined` → every consumer uses `?? 0`. No migration needed for additive fields.
- **Indexes**: Mongoose builds schema indexes when the model first connects (autoIndex on). On a large collection, create them in Atlas ahead of time instead.
- **Run tokens v2 (GameSession)**: after the release that ships them, run `npm run migrate:session-indexes` (dry run: counts records and lists indexes) then `npm run migrate:session-indexes -- --apply` with the production `MONGODB_URI`. It gives old records an `expiresAt` and drops the old `createdAt_1` TTL index (two TTL indexes would delete records on the shorter one). v1 tokens are accepted until 2027-01-15, so clients cached from before the release keep saving.
- **Renames / reshapes** need a one-off script in `scripts/` (pattern: `scripts/migrate-wordle.mjs`) run manually against production *after* backing up, and a release that reads both shapes. Never rename existing stat fields (orphans stored records — `score-leaderboard` skill).
- New ids in `Match.gameType` enum must ship before any client posts that `gameType` (they ship together in one Vercel deploy, so this only matters for hot-fixes).

## 5. Smoke test after deploy

```bash
python3 .claude/skills/deploy/scripts/smoke.py --socket https://<socket-host> --site https://<web-domain>
```

Checks `/health`, `/stats`, `/lobbies` on the socket server and that the site, `/games` and `/api/leaderboard` answer. Then by hand (2 min):

- one logged-in solo run: `POST /api/games/session` 201 → `PATCH /api/users/:id/score` 200 → `POST /api/matches` 201;
- the new / changed game at 375 px and desktop;
- multiplayer: two windows, create + join a room, finish one match (single `POST /api/matches`);
- browser console clean; no CORS errors on the socket connection.

## 6. When production breaks

- Vercel: the Vercel MCP tools (`list_deployments`, `get_deployment`, `list_deployment_events` for the build log, `get_runtime_errors` then `get_runtime_logs` for API failures) or `vercel logs <url>`. Typical causes: missing env var (500 at import of `mongodb.ts`), Atlas IP allow-list, a route missing from `VALID_GAMES` (400s — `score-leaderboard` troubleshooting table).
- Railway: service logs show `Allowed origins: …` on boot — confirm it matches the site origin. Socket CORS errors in the browser = `CLIENT_ORIGIN` mismatch (scheme, `www`, trailing slash).
- **Rollback**: Vercel → promote the previous production deployment (instant, no rebuild); Railway → redeploy the previous deployment. Roll back the web app and socket server together if the release changed the protocol. Ask the user before either.

## 7. Report

Which services were deployed (commit SHA / deployment URL), preflight + verify results, smoke-test results, anything skipped, and follow-ups (e.g. env var to add, old protocol handling to remove later).
