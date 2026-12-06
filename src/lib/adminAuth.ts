/**
 * Admin access for /admin and /api/admin/*.
 *
 * An admin is an account listed in `ADMIN_USER_IDS` (comma-separated MongoDB ids, not names:
 * a name can change hands after a rename) that has a PIN and sends its current sign-in cookie.
 * Unset = nobody is an admin. Writes also need a same-origin request (the cookie is SameSite=Lax;
 * this is a second guard against cross-site posts).
 */

import mongoose from 'mongoose';
import User from '@/models/User';
import { requireSignedIn } from '@/lib/authSession';

export type AdminCheck =
  | { ok: true; adminId: string; adminName: string }
  | { ok: false; status: number; error: string };

export function adminIds(): Set<string> {
  return new Set(
    (process.env.ADMIN_USER_IDS || '')
      .split(',')
      .map((s) => s.trim())
      .filter((s) => mongoose.Types.ObjectId.isValid(s))
  );
}

const DENIED: AdminCheck = { ok: false, status: 403, error: 'Admin access only' };

/** Call after dbConnect(). */
export async function requireAdmin(request: Request, { write = false } = {}): Promise<AdminCheck> {
  if (write && !sameOrigin(request)) return DENIED;
  const ids = adminIds();
  if (ids.size === 0) return DENIED;
  const auth = await requireSignedIn(request);
  if (!auth.ok) return { ok: false, status: auth.status, error: auth.error };
  if (!ids.has(auth.userId) || !auth.hasPin) return DENIED;
  const me = await User.findById(auth.userId).select('username banned').lean();
  if (!me || me.banned) return DENIED;
  return { ok: true, adminId: auth.userId, adminName: me.username };
}

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}
