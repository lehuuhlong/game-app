# Enemy AI patterns — what this repo already ships

Reuse these instead of inventing new AI from scratch. Every pattern below runs in the existing games today; copy the shape, then give it your own names, numbers and tells (the game must stay original — see the originality check in `game-auditor`).

Reference code:

| Game | Files | AI style |
|---|---|---|
| Neon Maze Muncher | `src/games/mazemuncher/{maze,walker,ai}.ts` | grid walkers, BFS distance fields, personality targets, global mode schedule |
| Cyber Tank 1990 | `src/games/tankbattle/{physics,ai,boss,hazards}.ts` | free-moving units on a tile map, budgeted BFS paths, line of sight, telegraphed attacks, scripted boss phases |
| Cyber Space Invaders | `src/games/spaceinvaders/useSpaceInvadersEngine.ts` | formation + boss skills (legacy single file — read, don't copy the structure) |

## Ground rules

- **AI mutates the world in place and pushes events** (`world.events.push({ type: 'charge', … })`); the engine turns events into sounds, shake and HUD updates. AI never calls `setState`, never plays audio directly, never `splice`s arrays (set `dead = true`).
- **Deterministic where it matters**: level generation takes a seed (`createRng(seed)` mulberry32 + `stageSeed(runSeed, stage)` in `mazemuncher/maze.ts`), so a stage can be reproduced from the run seed. Pass the RNG into AI (`ctx.random`) instead of calling `Math.random()` when you need replays.
- **All tunables in `config.ts`** (`CONFIG`, `ENEMY_STATS`, `BOSS_DEFS`) — balance passes become one-line edits (`balance-gameplay` skill).
- **Every threat is readable**: anything that can kill the player gets a visible wind-up first (aim line, target ring, chevrons, ghost marker). Fairness comes from telegraphs, not from low damage.

## 1. Grid movement: decide only on tile centres

`mazemuncher/walker.ts` — a walker sits on tile `(tx, ty)` and is `progress ∈ [0, 1)` of the way to the next tile along `dir`.

- `advanceWalker(w, dist, maze, allowPen, onCenter)` moves `dist` tiles per frame, calls `onCenter(w)` on every tile centre it reaches (that is where AI picks a new direction and where the player's buffered turn is applied), and stops if the way ahead is blocked.
- `reverseWalker` turns around mid-tile by swapping to the tile ahead with `progress = 1 - progress`.
- Loop guard: `while (left > 0 && w.moving && guard++ < 8)` — never an unbounded `while` on floats (bug catalog #3).
- Speeds are tiles/second × `dt`, so behaviour is frame-rate independent.

Use it for: maze chases, snake-likes, grid tactics, anything where turning between tiles would look wrong.

## 2. BFS distance field (many agents, one target)

`distanceField(maze, tx, ty, allowPen)` in `mazemuncher/maze.ts` floods from the **target** and returns an `Int16Array` of step counts (`-1` = unreachable). An agent at a junction looks up its neighbours and steps to the one with the smallest distance — no path list to store, and wrap tunnels just work via `wrapX`.

- **Cache per frame** (`FieldCache` in `mazemuncher/ai.ts`, key `x,y,allowPen`, cleared every frame / on maze change) so several agents aiming at the same tile share one flood. ~480 tiles → cheap enough per decision.
- Reuse the typed arrays; don't allocate a new queue per call in hot paths.
- Out-of-grid targets → `nearestFloor(maze, x, y)` first.
- Forbid reversing except on mode switches (`options()` filters `opposite(s.dir)`), so agents commit to corridors and don't jitter.

## 3. Budgeted A→B path (free movement on a tile map)

`findPath(tiles, from, to)` in `tankbattle/physics.ts` is a BFS over the tile grid using preallocated `bfsPrev` / `bfsQueue` buffers; it returns tile indices to walk through.

`chase()` in `tankbattle/ai.ts` is the pattern to copy:

- **Re-path on a jittered timer** (`pathTimer = 0.55 + Math.random() * 0.15`), not every frame — the jitter stops all enemies re-pathing on the same frame.
- **Per-frame search budget**: `world.pathBudget` is reset each frame; when it is spent, the enemy retries in 30–80 ms. This caps the worst-case frame cost no matter how many enemies are alive.
- Follow the path by steering toward the next tile centre and `shift()` it within 3 px; fall back to a straight line when there is no path; `stopAt` distance to hold range.
- `moveCircle(tiles, e, dx, dy)` resolves wall collisions; a `true` return (blocked) is a cue to pick a new wander direction.

## 4. Personalities = different targets, same pathing

Variety comes from **where** each agent aims, not from different movement code (`chaseTarget()` in `mazemuncher/ai.ts`): direct chase, a point ahead of the player's heading, a point offset to one side, chase-when-far / retreat-when-close, plus a small random-turn chance. When you design a new roster, invent your own target rules and tells — don't reproduce a well-known game's exact set.

Tank archetypes do the same with free movement (`updateSkitter` … `updatePhantom`): each one is a small function with one idea (keeps distance, flanks a shield, charges then dashes, seeds mines, buffs allies). Rule of thumb: **one verb per archetype**, readable from its silhouette and its telegraph.

## 5. Global modes on a schedule

Alternate pressure and relief at the director level (Maze Muncher's SCATTER ⇄ CHASE schedule, frightened state after a power core). Agents reverse once on a mode switch so the change is visible. Keep the schedule in `CONFIG` and loosen it as levels progress rather than adding more agents.

## 6. Telegraph → commit → recover

Every attack is a tiny state machine with three timers on the entity (no `setTimeout` — bug catalog #6):

```ts
if (e.chargeTimer > 0) {              // TELEGRAPH: draw the aim line, turret tracks slowly so sidestepping works
  e.chargeTimer -= dt;
  e.turretAngle = rotateToward(e.turretAngle, toPlayer, 1.6 * dt);
  if (e.chargeTimer <= 0) {           // COMMIT
    fireEnemyShell(world, e.x, e.y, e.radius, e.turretAngle, CONFIG.hunterShellSpeed);
    e.fireTimer = enemyCooldown(world, e); // RECOVER
  }
  return;
}
```

(`updateHunter` in `tankbattle/ai.ts`.) The renderer reads `chargeTimer` to draw the tell; the engine plays a cue from the `charge` event. Tracking speed during the wind-up is the main fairness knob.

## 7. Scripted boss phases

`tankbattle/boss.ts` + `BOSS_DEFS` in `config.ts`:

- A boss is data: `hp`, `speeds[]`, `thresholds[]` (HP fractions that switch phase), `cooldowns[]` and `scripts[]` — one attack list per phase, cycled with `scriptIndex`.
- `startNextStep` picks the next step, applies **fallbacks** when a step is impossible right now (summon over the add cap → fan; blink with no free anchor → lance), sets `windup = BOSS_WINDUP[attack]` and emits `bossTelegraph`.
- `runActive` executes the attack; `finishStep` sets the phase's cooldown. Damage and phase shifts live in `combat.ts`.
- Scale with loops (`hp × (1 + bossHpPerLoop × loop)`) instead of new code paths.

## 8. Crowd hygiene

- **Separation**: `separate()` in `tankbattle/ai.ts` pushes overlapping units apart by half the overlap each (squared-distance early-out, skip `d2 < 1e-6`). It is O(n²) — fine below ~40 units; above that, bucket by tile.
- **Caps**: limit simultaneous adds/mines/projectiles in `CONFIG` (`bossMaxAdds`) and degrade gracefully (fallback attack) rather than spawning anyway.
- **Stall watchdogs**: if a level can only end when every enemy dies, guarantee they can always be reached or killed (bug catalog #4).

## Checklist for a new AI

- [ ] Movement frame-rate independent (`speed × dt`), bounded loops, `Number.isFinite` on positions.
- [ ] Pathfinding cost bounded per frame (cache or budget), buffers preallocated.
- [ ] Every lethal action has a telegraph the player can read and react to (≥ 0.4 s on normal difficulty).
- [ ] All numbers in `config.ts`; difficulty ramps with clamps.
- [ ] AI emits events; sounds/shake/HUD react to events.
- [ ] Original roster: own names, silhouettes, tells and target rules.
- [ ] Anti-cheat rule updated if enemy count or points per kill changed (`score-leaderboard`).
