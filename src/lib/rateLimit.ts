/**
 * Rate limiter.
 *
 * - With Upstash Redis configured (`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`, or
 *   the `KV_REST_API_URL` + `KV_REST_API_TOKEN` pair the Vercel integration sets), limits are
 *   fixed-window counters shared by every server instance.
 * - Without it, or when Redis does not answer within a second, an in-memory sliding window
 *   per instance (serverless instances each count on their own).
 */

interface RateLimitRecord {
  timestamps: number[];
}

const rateLimitStore = new Map<string, RateLimitRecord>();

// Clean up expired entries every 3 minutes
if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    const now = Date.now();
    for (const [key, record] of rateLimitStore.entries()) {
      record.timestamps = record.timestamps.filter((t) => now - t < 120_000);
      if (record.timestamps.length === 0) {
        rateLimitStore.delete(key);
      }
    }
  }, 180_000);
}

/**
 * Check if an action is allowed within the sliding window.
 *
 * @param key Unique key (e.g. `ip:endpoint` or `user:endpoint`)
 * @param limit Maximum number of requests allowed in window
 * @param windowMs Window duration in milliseconds (default: 60s)
 */
export type RateLimitResult = { success: boolean; remaining: number; retryAfter?: number };

let memoryWarned = false;

export async function checkRateLimit(key: string, limit = 15, windowMs = 60_000): Promise<RateLimitResult> {
  const shared = await checkRedisRateLimit(key, limit, windowMs);
  if (!shared && !memoryWarned && process.env.NODE_ENV === 'production' && !redisConfig()) {
    // Serverless instances each count on their own: limits are only a fraction as strict.
    memoryWarned = true;
    console.warn('[rateLimit] No Upstash Redis configured: using per-instance in-memory limits in production.');
  }
  return shared ?? checkMemoryRateLimit(key, limit, windowMs);
}

/** Whether limits are shared by every instance (Upstash Redis configured), for the health check. */
export function hasSharedRateLimit(): boolean {
  return redisConfig() !== null;
}

function redisConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ''), token } : null;
}

let redisWarned = false;

async function checkRedisRateLimit(key: string, limit: number, windowMs: number): Promise<RateLimitResult | null> {
  const cfg = redisConfig();
  if (!cfg) return null;
  const now = Date.now();
  const window = Math.floor(now / windowMs);
  const redisKey = `rl:${key}:${window}`;
  try {
    const res = await fetch(`${cfg.url}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cfg.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify([
        ['INCR', redisKey],
        ['PEXPIRE', redisKey, String(windowMs)],
      ]),
      signal: AbortSignal.timeout(1000),
      cache: 'no-store',
    });
    if (!res.ok) throw new Error(`Redis HTTP ${res.status}`);
    const out = (await res.json()) as { result?: unknown; error?: string }[];
    const count = Number(out?.[0]?.result);
    if (!Number.isFinite(count)) throw new Error(out?.[0]?.error || 'Unexpected Redis reply');
    if (count > limit) {
      const retryAfter = Math.max(1, Math.ceil(((window + 1) * windowMs - now) / 1000));
      return { success: false, remaining: 0, retryAfter };
    }
    return { success: true, remaining: limit - count };
  } catch (err) {
    if (!redisWarned) {
      redisWarned = true;
      console.warn('[rateLimit] Redis unavailable, using the in-memory limiter:', (err as Error).message);
    }
    return null;
  }
}

function checkMemoryRateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  let record = rateLimitStore.get(key);

  if (!record) {
    record = { timestamps: [] };
    rateLimitStore.set(key, record);
  }

  // Remove timestamps outside the window
  record.timestamps = record.timestamps.filter((t) => now - t < windowMs);

  if (record.timestamps.length >= limit) {
    const oldestTimestamp = record.timestamps[0];
    const retryAfter = Math.ceil((oldestTimestamp + windowMs - now) / 1000);
    return {
      success: false,
      remaining: 0,
      retryAfter: Math.max(1, retryAfter),
    };
  }

  record.timestamps.push(now);
  return {
    success: true,
    remaining: limit - record.timestamps.length,
  };
}

/**
 * The rate-limit identity of an IPv6 address: its /64 network. One home or phone line holds a
 * whole /64, so counting single addresses would let one client rotate through billions of them.
 */
function networkOf(ip: string): string {
  const addr = ip.replace(/^\[|\]$/g, '').split('%')[0];
  if (!addr.includes(':')) return addr;
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(addr);
  if (mapped) return mapped[1];
  const [head, tail = ''] = addr.split('::');
  const left = head ? head.split(':') : [];
  const right = addr.includes('::') && tail ? tail.split(':') : [];
  const groups = addr.includes('::') ? [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right] : left;
  return `${groups.slice(0, 4).map((g) => g.toLowerCase().replace(/^0+(?=.)/, '')).join(':')}::/64`;
}

/**
 * Client IP of a request, as a rate-limit key (an IPv6 address counts as its /64 network).
 * Vercel sets `x-vercel-forwarded-for` and `x-real-ip` itself (a client cannot forge them
 * there), so those come first. Elsewhere `x-forwarded-for` is read from the right: the last
 * entry is the one the nearest proxy appended, the first one is whatever the client sent.
 */
export function getClientIp(request: Request): string {
  const trusted = request.headers.get('x-vercel-forwarded-for') || request.headers.get('x-real-ip');
  if (trusted) return networkOf(trusted.split(',')[0].trim());
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const hops = forwarded.split(',').map((h) => h.trim()).filter(Boolean);
    if (hops.length) return networkOf(hops[hops.length - 1]);
  }
  return '127.0.0.1';
}
