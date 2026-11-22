---
name: game-audio
description: Procedural Web Audio API sound design for Game Portal games — the per-game sounds.ts module pattern (one lazy AudioContext, persisted mute, click-free envelopes, node cleanup, voice throttling) and a recipe library for jumps, lasers, hits, coins, explosions, power-ups, level-up and game-over jingles, plus debugging silent/clicking/distorted audio. Use when adding or changing sound effects or music, or for "thêm âm thanh", "âm thanh bị rè", "không có tiếng", "mute".
argument-hint: <game-id> [effects to add or problem]
---

# Game audio (Web Audio API only)

Target: $ARGUMENTS

No `.mp3/.wav/.ogg` files — every sound is synthesized. Start from `.claude/skills/new-game/assets/sounds.ts.tmpl` (exports `tone()`/`noiseBurst()` helpers, `isMuted/setMuted/unlockAudio`, throttling). Reference implementations: `src/games/brickbreaker/sounds.ts` (stereo pan, combo pitch), `src/games/spaceinvaders/sounds.ts` (large SFX library), `src/games/neonsnake/sounds.ts`.

## Module rules

- **One lazily created `AudioContext`** per module (`getCtx()`), created/resumed only after a user gesture; call `unlockAudio()` from the Start button / first key. Never create a context per sound (browsers cap them and audio dies).
- `typeof window === 'undefined'` guard — modules are imported by client components that are also server-rendered.
- **Mute** persisted in `localStorage['<id>-sound-muted']`; every `play*` returns early when muted; HUD shows the state; `M` toggles.
- **Envelopes always**: `setValueAtTime(0.0001)` → `linearRamp` to peak in ~5 ms → `exponentialRamp` to `0.0001` → `linearRamp` to 0; `stop()` just after. No envelope = clicks.
- **Cleanup**: `osc.onended = () => { osc.disconnect(); gain.disconnect(); panner?.disconnect(); }`.
- **Loudness**: peak gain ≤ 0.3 per voice (0.1–0.2 typical); throttle rapid repeats (`throttled('hit', 30)`) so 20 simultaneous hits don't clip.
- **Spatial**: `StereoPannerNode` with `pan = (x / V_WIDTH) * 2 - 1` (feature-detect `createStereoPanner`).
- Call sounds from engine events (collision, level up, game over), never from render.

## Recipes (using the template's `tone()` / `noiseBurst()`)

| Effect | Recipe |
|---|---|
| UI click | `tone({ type: 'square', from: 900, duration: 0.03, volume: 0.06 })` |
| Jump / flap | `tone({ type: 'square', from: 300, to: 620, duration: 0.12, volume: 0.1 })` |
| Laser | `tone({ type: 'sawtooth', from: 1400, to: 220, duration: 0.12, volume: 0.08 })` |
| Hit / thud | `tone({ type: 'triangle', from: 220, to: 90, duration: 0.09, volume: 0.2 })` + optional `noiseBurst(0.05, 0.08, 900)` |
| Coin / pickup | `tone({ type: 'square', from: 988, duration: 0.06 })` then `tone({ type: 'square', from: 1319, duration: 0.14, delay: 0.06 })` |
| Combo ladder | `from = 520 * 1.06 ** min(combo, 12)` (pitch climbs, capped) |
| Explosion | `noiseBurst(0.35, 0.22, 1800)` + `tone({ type: 'sawtooth', from: 160, to: 40, duration: 0.3, volume: 0.1 })` |
| Power-up | rising arpeggio C–E–G–C (523, 659, 784, 1047 Hz), 0.06 s apart, triangle |
| Level up | same arpeggio slower (0.08 s) + final note held 0.25 s |
| Life lost | `tone({ type: 'sawtooth', from: 440, to: 110, duration: 0.45, volume: 0.12 })` |
| Game over | descending G–E–C–G (392, 330, 262, 196 Hz), 0.16 s apart, triangle |
| Warning beep | two `square` 880 Hz blips, 0.08 s each, 0.12 s apart (throttle to ≥ 0.5 s) |

**Looping hum / music**: create one oscillator (or two detuned) through a gain set by `setTargetAtTime`, keep the nodes in module state, expose `startHum()` / `stopHum()` (ramp gain to 0 over 50 ms, then `stop()` + disconnect). Stop it on pause, game over and unmount. Keep loops very quiet (≤ 0.05).

## Debugging

| Problem | Cause → fix |
|---|---|
| Silent on first play | context created before a gesture stays `suspended` → `unlockAudio()` in the Start handler; check the mute flag |
| Silent after a while | a new `AudioContext` per sound, or nodes never disconnected → single shared context, `onended` cleanup |
| Clicks / pops | gain jumps without ramps; starting at exactly 0 with an exponential ramp (use 0.0001) |
| Distortion | too many overlapping voices or peak gains summing > 1 → throttle, lower volumes, optional master `DynamicsCompressorNode` |
| Error `exponentialRampToValueAtTime` | target value ≤ 0 → use `Math.max(1, hz)` for frequency, `0.0001` for gain |
| Plays during pause | sound triggered from a timer that ignores `statusRef` → check status before playing |
