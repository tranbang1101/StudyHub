import { describe, expect, it } from 'vitest';
import { initializeDatabase } from '../../src/database/migrator';
import SqliteSessionStore from '../../src/services/sqliteSessionStore';

describe('SQLite session store', () => {
  it('persists, loads, expires and destroys session records', async () => {
    const db = initializeDatabase(':memory:').db;
    const store = new SqliteSessionStore({ db, ttlMs: 60_000 });
    const value = { userId: 42, cookie: { maxAge: 60_000 } };
    const call = (method, ...args) => new Promise((resolve, reject) => {
      store[method](...args, (error, result) => error ? reject(error) : resolve(result));
    });

    try {
      await call('set', 'session-one', value);
      expect(await call('get', 'session-one')).toMatchObject({ userId: 42 });
      await call('touch', 'session-one', { ...value, cookie: { maxAge: 90_000 } });
      expect(db.prepare('SELECT expires_at FROM sessions WHERE sid = ?').get('session-one').expires_at).toBeGreaterThan(Date.now());
      await call('destroy', 'session-one');
      expect(await call('get', 'session-one')).toBeNull();
      await call('set', 'expired', { userId: 7, cookie: { expires: new Date(Date.now() - 1000) } });
      expect(await call('get', 'expired')).toBeNull();

      for (let index = 0; index < 98; index += 1) {
        await call('set', `active-${index}`, { userId: index, cookie: { maxAge: 60_000 } });
      }
      expect(await call('get', 'active-97')).toMatchObject({ userId: 97 });
    } finally {
      store.close();
      db.close();
    }
  });
});
