interface BucketEntry {
  timestamps: number[];
}

const memoryStore = new Map<string, BucketEntry>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * In-memory sliding-window rate limiter per Fluid Compute instance.
 * Enforces abuse protection on AI chat, request creation, review submission, and reports.
 */
export function checkRateLimit(params: {
  key: string;
  limit: number;
  windowMs: number;
  now?: number;
}): RateLimitResult {
  const { key, limit, windowMs, now = Date.now() } = params;
  const cutoff = now - windowMs;

  // Periodic cleanup when store grows
  if (memoryStore.size > 2000) {
    for (const [k, entry] of memoryStore.entries()) {
      const valid = entry.timestamps.filter((ts) => ts > cutoff);
      if (valid.length === 0) {
        memoryStore.delete(k);
      } else {
        entry.timestamps = valid;
      }
    }
  }

  const existing = memoryStore.get(key) ?? { timestamps: [] };
  const activeTimestamps = existing.timestamps.filter((ts) => ts > cutoff);

  if (activeTimestamps.length >= limit) {
    const oldest = activeTimestamps[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    memoryStore.set(key, { timestamps: activeTimestamps });
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  activeTimestamps.push(now);
  memoryStore.set(key, { timestamps: activeTimestamps });

  return {
    allowed: true,
    remaining: Math.max(0, limit - activeTimestamps.length),
    retryAfterSeconds: 0,
  };
}

export function getClientIdentifier(request: Request, userId?: string | null): string {
  if (userId) return `user:${userId}`;
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const ip = forwarded.split(',')[0]?.trim();
    if (ip) return `ip:${ip}`;
  }
  const realIp = request.headers.get('x-real-ip');
  if (realIp) return `ip:${realIp.trim()}`;
  return 'ip:anonymous';
}
