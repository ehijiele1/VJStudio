import { createClient, type RateLimitEntry } from "./memory-store";

const windowMs = Number(process.env.RATE_LIMIT_WINDOW_MS || 900000);
const max = Number(process.env.RATE_LIMIT_MAX || 100);

const store = createClient({ windowMs });

export interface RateLimitResult {
  success: boolean;
  remaining: number;
  resetAt: number;
}

export async function rateLimit(
  key: string,
  opts: { limit?: number; windowMs?: number } = {},
): Promise<RateLimitResult> {
  const limit = opts.limit ?? max;
  const window = opts.windowMs ?? windowMs;

  const entry: RateLimitEntry | null = await store.get(key);
  const now = Date.now();

  if (!entry || entry.resetAt <= now) {
    await store.set(key, { count: 1, resetAt: now + window });
    return { success: true, remaining: limit - 1, resetAt: now + window };
  }

  if (entry.count >= limit) {
    return { success: false, remaining: 0, resetAt: entry.resetAt };
  }

  await store.increment(key, entry);
  return { success: true, remaining: limit - (entry.count + 1), resetAt: entry.resetAt };
}

export function rateLimitKey(identifier: string, endpoint: string): string {
  return `${endpoint}:${identifier}`;
}
