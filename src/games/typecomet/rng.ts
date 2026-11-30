/**
 * Gameplay random source for Keystroke Comet.
 *
 * Solo runs use Math.random. A duel seeds it, so both players get the same opening: the same
 * words, spawn positions, speeds and wobble while their fields look alike. The streams drift
 * apart as the players diverge (which comets are alive changes the next word pick).
 * Cosmetic randomness (particles, stars, shake, miss shots) keeps using Math.random.
 */

let current: () => number = Math.random;

/** Next gameplay random number in [0, 1). */
export function rand(): number {
  return current();
}

/** Seed the gameplay stream (duel), or `null` to go back to Math.random (solo). */
export function seedRandom(seed: number | null): void {
  current = seed === null ? Math.random : mulberry32(seed);
}

/** Small, fast 32-bit PRNG with good distribution for game use. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
