import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { loadConfig, ROOT_DIR } from '../../src/config/env';

describe('Environment Configuration', () => {
  it('resolves relative DB_PATH against the project root', () => {
    const config = loadConfig({ DB_PATH: 'data/custom-test.db', PORT: '4100' });

    expect(config.port).toBe(4100);
    expect(config.dbPath).toBe(path.resolve(ROOT_DIR, 'data/custom-test.db'));
  });

  it('preserves :memory: for in-memory test databases', () => {
    const config = loadConfig({ DB_PATH: ':memory:', NODE_ENV: 'test' });

    expect(config.dbPath).toBe(':memory:');
    expect(config.isTest).toBe(true);
    expect(config.isProduction).toBe(false);
  });
});
