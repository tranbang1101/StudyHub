import { afterEach, describe, expect, it } from 'vitest';
import * as limiter from '../../src/services/aiRateLimiter';

describe('AI request rate limiter', () => {
  afterEach(() => limiter.reset());

  it('limits requests per user and opens a new window after one minute', () => {
    for (let i = 0; i < limiter.MAX_REQUESTS; i += 1) {
      expect(limiter.consume(42, 1000 + i).allowed).toBe(true);
    }
    expect(limiter.consume(42, 2000)).toMatchObject({ allowed: false, retryAfterMs: 59000 });
    expect(limiter.consume(43, 2000).allowed).toBe(true);
    expect(limiter.consume(42, 61000).allowed).toBe(true);
  });
});
