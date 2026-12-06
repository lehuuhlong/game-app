import type { Instrumentation } from 'next';

/**
 * Uncaught server errors (render, route handlers, server actions) are recorded as
 * `server_error` OpsEvents for the admin page. Route handlers that catch their own errors and
 * answer 500 are not seen here; they still log to the runtime console.
 */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const message = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
  const digest =
    typeof err === 'object' && err !== null && 'digest' in err ? String((err as { digest: unknown }).digest) : null;
  const { writeOpsEvent } = await import('@/lib/opsLog');
  await writeOpsEvent({
    kind: 'server_error',
    reason: message,
    // Path without the query string: queries may carry names or tokens.
    where: `${request.method} ${request.path.split('?')[0]} (${context.routeType})`,
    digest,
  });
};
