/**
 * POST /api/ops/client-error — a page error boundary's report (src/app/error.tsx,
 * src/app/global-error.tsx), stored as a `client_error` OpsEvent for the admin page.
 *
 * Body: { message: string, digest?: string, path?: string }. Anyone may report, so the body is
 * clipped and each address may send a few reports a minute; the answer is always 204.
 */

import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { recordOpsEvent } from '@/lib/opsLog';

const NO_CONTENT = () => new Response(null, { status: 204 });

export async function POST(request: Request) {
  const rate = await checkRateLimit(`client_error:${getClientIp(request)}`, 5, 60_000);
  if (!rate.success) return NO_CONTENT();

  const text = await request.text().catch(() => '');
  if (!text || text.length > 4_000) return NO_CONTENT();
  let body: { message?: unknown; digest?: unknown; path?: unknown };
  try {
    body = JSON.parse(text);
  } catch {
    return NO_CONTENT();
  }
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (!message) return NO_CONTENT();
  const path = typeof body.path === 'string' && body.path.startsWith('/') ? body.path.split('?')[0] : null;

  recordOpsEvent({
    kind: 'client_error',
    reason: message,
    where: path,
    digest: typeof body.digest === 'string' ? body.digest : null,
  });
  return NO_CONTENT();
}
