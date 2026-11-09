/**
 * Anti-Cheat Rule Template for src/lib/gameSecurity.ts
 * Replace placeholders <Game>, <MAX_SCORE>, <MIN_SECONDS>, <MAX_RATE>, <MIN_RATE>
 */

export function validateTemplateGameScore(
  score: number,
  durationSeconds: number,
  options?: { actionLog?: unknown[] }
): { valid: boolean; reason?: string } {
  // 1. Theoretical Maximum Threshold
  const MAX_THEORETICAL_SCORE = 100000;
  if (score > MAX_THEORETICAL_SCORE) {
    return { valid: false, reason: '<Game> score exceeds maximum threshold' };
  }

  // 2. Minimum Duration Check (score > threshold requires at least minSeconds)
  const THRESHOLD = 100;
  const MIN_SECONDS = 5;
  if (score > THRESHOLD && durationSeconds < MIN_SECONDS) {
    return { valid: false, reason: 'Duration too short for <Game> score' };
  }

  // 3. Rate-of-Score (Points per second)
  const MAX_RATE = 20; // max points per second
  if (durationSeconds > 0 && score / durationSeconds > MAX_RATE) {
    return { valid: false, reason: 'Rate of score exceeds realistic threshold' };
  }

  // 4. Idle Session Exploitation Detection
  if (score > 50) {
    const MIN_RATE = 0.5; // at least 1 point per 2 seconds
    const GRACE_SECONDS = 180; // 3 minutes grace
    const maxAllowedDuration = score / MIN_RATE + GRACE_SECONDS;
    if (durationSeconds > maxAllowedDuration) {
      return { valid: false, reason: 'Session duration is excessively inflated for score' };
    }
  }

  // 5. Action Log Monotonicity & Proof-of-Play (Optional)
  if (score > 500 && options?.actionLog) {
    if (!Array.isArray(options.actionLog) || options.actionLog.length === 0) {
      return { valid: false, reason: 'Missing action log verification for high score' };
    }
  }

  return { valid: true };
}
