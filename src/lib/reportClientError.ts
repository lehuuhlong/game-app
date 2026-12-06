/**
 * Send a page error to POST /api/ops/client-error (admin page). Browser only; best effort:
 * `sendBeacon` when available so the report survives a navigation, never throws.
 */
export function reportClientError(error: unknown, digest?: string): void {
  try {
    const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    const body = JSON.stringify({ message: message.slice(0, 500), digest, path: window.location.pathname });
    const blob = new Blob([body], { type: 'application/json' });
    if (!navigator.sendBeacon?.('/api/ops/client-error', blob)) {
      void fetch('/api/ops/client-error', { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'application/json' } }).catch(() => {});
    }
  } catch {
    // Reporting must never add a second error.
  }
}
