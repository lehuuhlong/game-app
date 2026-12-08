// The secret shared with the web app (MATCH_RESULT_SECRET): it signs match results and keys the
// socket identity and friends tokens. The development fallback is public in the repository, so a
// deployed server refuses to start without the real one (anyone could otherwise forge results and
// sign in as any account). Keep in sync with matchResultSecret() in src/lib/serverKeys.ts.

const DEV_MATCH_RESULT_SECRET = "game-portal-duel-result-dev-key";

/** Production, or any Railway deployment (a Railway service may run without NODE_ENV). */
function isDeployed(): boolean {
  return (
    process.env.NODE_ENV === "production" ||
    Boolean(process.env.RAILWAY_ENVIRONMENT_NAME || process.env.RAILWAY_ENVIRONMENT)
  );
}

function resolveSecret(): string {
  const value = process.env.MATCH_RESULT_SECRET;
  if (value) return value;
  if (isDeployed()) {
    throw new Error("MATCH_RESULT_SECRET must be set (the same value as on the web app)");
  }
  console.warn("⚠️ MATCH_RESULT_SECRET is not set: using the public development key.");
  return DEV_MATCH_RESULT_SECRET;
}

/** Read once at startup: a missing secret stops the server before it accepts any connection. */
export const MATCH_RESULT_SECRET = resolveSecret();
