import { describe, expect, it } from 'vitest';
import { createAuthRateLimiter } from '../../src/services/authRateLimiter';

describe('Authentication endpoint rate limits', () => {
  it('limits one client per policy, keeps policies independent and expires buckets', () => {
    let now = 1_000;
    const limiter = createAuthRateLimiter('rate-limit-test-secret', () => now);

    for (let attempt = 0; attempt < 5; attempt += 1) {
      expect(limiter.consume('reset:client-a', 'passwordReset').allowed).toBe(true);
    }
    expect(limiter.consume('reset:client-a', 'passwordReset')).toMatchObject({
      allowed: false,
      retryAfterMs: 15 * 60 * 1000
    });
    expect(limiter.consume('login:client-a', 'login').allowed).toBe(true);
    expect(limiter.consume('reset:client-b', 'passwordReset').allowed).toBe(true);

    now += 15 * 60 * 1000;
    expect(limiter.consume('reset:client-a', 'passwordReset')).toMatchObject({
      allowed: true,
      remaining: 4
    });
  });

  it('uses a separate higher ceiling only when explicitly created for test mode', () => {
    const limiter = createAuthRateLimiter('rate-limit-test-secret', () => 1_000);
    const testLimiter = createAuthRateLimiter('rate-limit-test-secret', () => 1_000, { testMode: true });

    for (let attempt = 0; attempt < 30; attempt += 1) {
      expect(limiter.consume('login:client-a', 'login').allowed).toBe(true);
      expect(testLimiter.consume('login:client-a', 'login').allowed).toBe(true);
    }
    expect(limiter.consume('login:client-a', 'login').allowed).toBe(false);
    expect(testLimiter.consume('login:client-a', 'login').allowed).toBe(true);
  });
});
