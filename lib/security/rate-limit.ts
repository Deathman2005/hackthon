/**
 * In-memory fixed-window rate limiter per client IP.
 *
 * Deployment note: In serverless environments (such as Vercel Functions),
 * process-local memory is scoped to each warm function instance rather than
 * shared across all instances. This provides a best-effort safeguard against
 * rapid bursts on a warm instance; durable distributed rate limiting requires
 * an external store (e.g. Redis), which is intentionally omitted in Round 2
 * to avoid external infrastructure dependencies.
 */

export interface RateLimitDecision {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAtMs: number;
  retryAfterSeconds: number;
}

interface BucketEntry {
  count: number;
  resetAtMs: number;
}

export class InMemoryRateLimiter {
  private readonly buckets = new Map<string, BucketEntry>();
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly maxTrackedKeys: number;

  constructor(options?: {
    maxRequests?: number;
    windowMs?: number;
    maxTrackedKeys?: number;
  }) {
    this.maxRequests = Math.max(1, options?.maxRequests ?? 15);
    this.windowMs = Math.max(1000, options?.windowMs ?? 60_000);
    this.maxTrackedKeys = Math.max(100, options?.maxTrackedKeys ?? 2000);
  }

  check(key: string, nowMs = Date.now()): RateLimitDecision {
    this.pruneExpired(nowMs);

    const existing = this.buckets.get(key);
    if (!existing || nowMs >= existing.resetAtMs) {
      const resetAtMs = nowMs + this.windowMs;
      this.buckets.set(key, { count: 1, resetAtMs });
      return {
        allowed: true,
        limit: this.maxRequests,
        remaining: Math.max(0, this.maxRequests - 1),
        resetAtMs,
        retryAfterSeconds: 0,
      };
    }

    if (existing.count >= this.maxRequests) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((existing.resetAtMs - nowMs) / 1000),
      );
      return {
        allowed: false,
        limit: this.maxRequests,
        remaining: 0,
        resetAtMs: existing.resetAtMs,
        retryAfterSeconds,
      };
    }

    existing.count += 1;
    return {
      allowed: true,
      limit: this.maxRequests,
      remaining: Math.max(0, this.maxRequests - existing.count),
      resetAtMs: existing.resetAtMs,
      retryAfterSeconds: 0,
    };
  }

  reset(): void {
    this.buckets.clear();
  }

  private pruneExpired(nowMs: number): void {
    if (this.buckets.size < this.maxTrackedKeys) {
      return;
    }
    for (const [key, entry] of this.buckets.entries()) {
      if (nowMs >= entry.resetAtMs) {
        this.buckets.delete(key);
      }
    }
  }
}

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) {
    return fallback;
  }
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export const analyzeRateLimiter = new InMemoryRateLimiter({
  maxRequests: parsePositiveInt(process.env.RATE_LIMIT_MAX_REQUESTS, 15),
  windowMs: parsePositiveInt(process.env.RATE_LIMIT_WINDOW_MS, 60_000),
});

export function extractClientIdentifier(headers: Headers): string {
  const forwardedFor = headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) {
      return firstIp;
    }
  }

  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }

  return "unknown-client";
}
