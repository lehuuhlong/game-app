---
name: deploy
description: Release checklist for the Game Portal's two deployables — the Next.js app on Vercel and the standalone Socket.io server (socket-server/) on Railway — covering environment variables (MONGODB_URI, NEXT_PUBLIC_SOCKET_URL, GAME_SESSION_SECRET, CLIENT_ORIGIN, PORT), deploy order for socket protocol changes, MongoDB index/field rollout, a preflight script, post-deploy smoke tests, reading Vercel build/runtime logs, and rollback. Use for "deploy", "release", "lên production", "đẩy lên Vercel", "Railway", "production bị lỗi sau khi deploy", "CORS socket", "env".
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
| `GAME_SESSION_SECRET` | Vercel | yes | HMAC key for game-session tokens (`src/lib/gameSession.ts`). Without it the code uses a hard-coded fallback that anyone with the source can use to forge tokens — always set a long random value in production. Rotating it invalidates in-flight runs (players get one 403, the client renews). Not in `.env.example` today. |
| `AUTH_SECRET` | Vercel | recommended | HMAC key for the `gp_auth` sign-in cookie of PIN-protected accounts (`src/lib/authSession.ts`). Falls back to `GAME_SESSION_SECRET`, then a built-in key. Rotating it signs every PIN account out once (they re-enter their PIN). |
| `MATCH_RESULT_SECRET` | Vercel **and** Railway | yes | HMAC key the socket server signs every online match result with (Caro, Chess, Battleship, Word Chain, Monopoly, Billiards, Keystroke Comet duels) (`socket-server/core/matchSignature.ts`); `POST /api/matches` verifies it (`src/lib/duelSignature.ts`) before counting a match. Must be the **same value on both**: a mismatch makes every online match record fail with 403. Deploy the socket server and the web app together: an old client posts unsigned results (400). Unset = a built-in dev key (forgeable; the socket server logs a warning in production). |
| `CLIENT_ORIGIN` | Railway | yes | Exact origin of the web app (`https://<domain>`, no trailing slash). The server allows **one** origin, so Vercel preview URLs can't connect — test multiplayer on production or run the socket server locally. |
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
