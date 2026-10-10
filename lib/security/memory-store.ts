export interface RateLimitEntry {
  count: number;
  resetAt: number;
}

export interface ClientOptions {
  windowMs: number;
}

export function createClient({ windowMs }: ClientOptions) {
  const map = new Map<string, RateLimitEntry>();

  // periodic cleanup to avoid unbounded memory growth (Availability)
  const interval = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of map) {
      if (entry.resetAt <= now) map.delete(key);
    }
  }, windowMs);
  interval.unref?.();

  return {
    async get(key: string): Promise<RateLimitEntry | null> {
      return map.get(key) ?? null;
    },
    async set(key: string, entry: RateLimitEntry): Promise<void> {
      map.set(key, entry);
    },
    async increment(key: string, entry: RateLimitEntry): Promise<void> {
      map.set(key, { count: entry.count + 1, resetAt: entry.resetAt });
    },
    async reset(key: string): Promise<void> {
      map.delete(key);
    },
  };
}
