import { AppError } from '@/server/shared/errors';

interface Bucket {
  timestamps: number[];
}

const buckets = new Map<string, Bucket>();

/**
 * Sliding-window in-memory rate limiter for auth, OTP, enquiry and upload endpoints.
 * In multi-instance production behind AWS ALB, swap store with Redis.
 */
export function enforceRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): void {
  const now = Date.now();
  const cutoff = now - windowMs;
  const bucket = buckets.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((ts) => ts > cutoff);

  if (bucket.timestamps.length >= maxRequests) {
    throw new AppError(
      429,
      'RATE_LIMIT_EXCEEDED',
      'Too many requests. Please wait a moment before trying again.'
    );
  }

  bucket.timestamps.push(now);
  buckets.set(key, bucket);
}
