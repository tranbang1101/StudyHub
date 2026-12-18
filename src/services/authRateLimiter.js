const crypto = require('crypto');

const POLICIES = Object.freeze({
  login: { limit: 30, windowMs: 15 * 60 * 1000 },
  registration: { limit: 5, windowMs: 60 * 60 * 1000 },
  passwordReset: { limit: 5, windowMs: 15 * 60 * 1000 },
  passwordResetView: { limit: 10, windowMs: 15 * 60 * 1000 },
  passwordResetConfirm: { limit: 8, windowMs: 15 * 60 * 1000 },
  verificationResend: { limit: 5, windowMs: 15 * 60 * 1000 },
  verificationView: { limit: 10, windowMs: 15 * 60 * 1000 },
  verificationConfirm: { limit: 8, windowMs: 15 * 60 * 1000 },
  googleStart: { limit: 10, windowMs: 15 * 60 * 1000 },
  googleCallback: { limit: 10, windowMs: 15 * 60 * 1000 },
  googleCompleteView: { limit: 10, windowMs: 15 * 60 * 1000 },
  googleComplete: { limit: 5, windowMs: 15 * 60 * 1000 },
  ssoIssue: { limit: 30, windowMs: 60 * 1000 },
  ssoExchange: { limit: 30, windowMs: 60 * 1000 },
  testUser: { limit: 100, windowMs: 60 * 60 * 1000 }
});

const MAX_BUCKETS = 50_000;

const TEST_POLICIES = Object.freeze(Object.fromEntries(
  Object.entries(POLICIES).map(([name, policy]) => [name, Object.freeze({ ...policy, limit: 1_000 })])
));

function createAuthRateLimiter(secret, now = () => Date.now(), { testMode = false } = {}) {
  const policies = testMode ? TEST_POLICIES : POLICIES;
  const buckets = new Map();
  let requestsSinceCleanup = 0;

  function consume(key, policyName) {
    const policy = policies[policyName];
    if (!policy) throw new Error(`Unknown auth rate-limit policy: ${policyName}`);
    const currentTime = now();
    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= currentTime) {
      bucket = { count: 0, resetAt: currentTime + policy.windowMs };
      if (!buckets.has(key) && buckets.size >= MAX_BUCKETS) {
        pruneExpired(currentTime);
        if (buckets.size >= MAX_BUCKETS) {
          return { allowed: false, retryAfterMs: policy.windowMs };
        }
      }
      buckets.set(key, bucket);
    }

    requestsSinceCleanup += 1;
    if (requestsSinceCleanup >= 256) {
      requestsSinceCleanup = 0;
      pruneExpired(currentTime);
    }

    if (bucket.count >= policy.limit) {
      return { allowed: false, retryAfterMs: Math.max(1, bucket.resetAt - currentTime) };
    }
    bucket.count += 1;
    return { allowed: true, remaining: policy.limit - bucket.count };
  }

  function middleware(policyName) {
    return (req, res, next) => {
      const clientAddress = req.ip || req.socket?.remoteAddress || 'unknown';
      const key = `${policyName}:${crypto.createHmac('sha256', secret).update(clientAddress).digest('hex')}`;
      const result = consume(key, policyName);
      if (result.allowed) return next();

      const retryAfter = Math.max(1, Math.ceil(result.retryAfterMs / 1000));
      res.set('Retry-After', String(retryAfter));
      res.set('Cache-Control', 'no-store');
      if (expectsJson(req)) {
        return res.status(429).json({ status: 'error', message: 'Too many requests. Please try again later.' });
      }
      return res.status(429).render('error', {
        title: '429 — Quá nhiều yêu cầu',
        statusCode: 429,
        heading: 'Quá nhiều yêu cầu',
        message: 'Vui lòng chờ một lúc rồi thử lại.'
      });
    };
  }

  function pruneExpired(currentTime) {
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= currentTime) buckets.delete(key);
    }
  }

  return { consume, middleware, pruneExpired };
}

function expectsJson(req) {
  const accept = typeof req.get === 'function' ? req.get('accept') : req.headers?.accept;
  const requestedWith = typeof req.get === 'function'
    ? req.get('x-requested-with')
    : req.headers?.['x-requested-with'];
  return (typeof req.path === 'string' && req.path.startsWith('/api/'))
    || Boolean(typeof req.is === 'function' && req.is('application/json'))
    || (typeof accept === 'string' && accept.toLowerCase().includes('application/json'))
    || requestedWith === 'XMLHttpRequest';
}

function authRateLimit(policyName) {
  return (req, res, next) => {
    const limiter = req.app.locals.authRateLimiter;
    if (!limiter) return next(new Error('Authentication rate limiter is unavailable.'));
    return limiter.middleware(policyName)(req, res, next);
  };
}

module.exports = { POLICIES, createAuthRateLimiter, authRateLimit };
