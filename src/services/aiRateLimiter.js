const WINDOW_MS = 60_000;
const MAX_REQUESTS = 10;
const buckets = new Map();

function consume(userId, now = Date.now()) {
  const key = String(userId);
  let bucket = buckets.get(key);
  if (!bucket || now - bucket.startedAt >= WINDOW_MS) {
    bucket = { startedAt: now, count: 0 };
    buckets.set(key, bucket);
  }

  if (bucket.count >= MAX_REQUESTS) {
    return {
      allowed: false,
      retryAfterMs: Math.max(1, WINDOW_MS - (now - bucket.startedAt))
    };
  }
  bucket.count += 1;

  if (buckets.size > 1000) {
    for (const [bucketKey, value] of buckets) {
      if (now - value.startedAt >= WINDOW_MS) buckets.delete(bucketKey);
    }
  }
  return { allowed: true, remaining: MAX_REQUESTS - bucket.count };
}

function reset() {
  buckets.clear();
}

module.exports = { consume, reset, MAX_REQUESTS, WINDOW_MS };
