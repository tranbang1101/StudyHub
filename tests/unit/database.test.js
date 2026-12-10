import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it, expect, afterEach } from 'vitest';
import { initializeDatabase } from '../../src/database/migrator';

const tempDirs = [];

function createTempDbPath() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'studyhub-db-test-'));
  tempDirs.push(dir);
  return path.join(dir, 'test.db');
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('SQLite Database Initialization & Migrations', () => {
  it('automatically creates database file, runs migrations, and seeds baseline roles/tiers', () => {
    const dbPath = createTempDbPath();
    const { db, appliedMigrations, appliedSeeds } = initializeDatabase(dbPath);

    expect(fs.existsSync(dbPath)).toBe(true);
    expect(appliedMigrations).toContain('001');
    expect(appliedSeeds).toContain('001');

    const roles = db.prepare('SELECT code FROM roles ORDER BY id ASC').all().map((r) => r.code);
    expect(roles).toEqual(['learner', 'lecturer', 'admin']);

    const tiers = db
      .prepare('SELECT code FROM subscription_tiers ORDER BY id ASC')
      .all()
      .map((t) => t.code);
    expect(tiers).toEqual(['free', 'premium']);

    db.close();
  });

  it('does not overwrite existing data or re-apply migrations when initialized again', () => {
    const dbPath = createTempDbPath();
    const first = initializeDatabase(dbPath);

    first.db
      .prepare("INSERT INTO system_settings (key, value, description) VALUES ('custom_key', 'custom_val', 'test')")
      .run();
    first.db.close();

    const second = initializeDatabase(dbPath);
    expect(second.appliedMigrations).toEqual([]);
    expect(second.appliedSeeds).toEqual([]);

    const row = second.db
      .prepare("SELECT value FROM system_settings WHERE key = 'custom_key'")
      .get();
    expect(row).toEqual({ value: 'custom_val' });

    second.db.close();
  });

  it('enforces foreign keys and unique constraints on users table', () => {
    const { db } = initializeDatabase(':memory:');

    expect(() => {
      db.prepare(
        "INSERT INTO users (email, password_hash, full_name, role_id, subscription_tier_id) VALUES ('bad@test.local', 'hash', 'Bad User', 999, 1)"
      ).run();
    }).toThrow();

    db.prepare(
      "INSERT INTO users (email, password_hash, full_name, role_id, subscription_tier_id) VALUES ('learner@test.local', 'hash', 'Learner One', 1, 1)"
    ).run();

    expect(() => {
      db.prepare(
        "INSERT INTO users (email, password_hash, full_name, role_id, subscription_tier_id) VALUES ('learner@test.local', 'hash', 'Duplicate Email', 1, 1)"
      ).run();
    }).toThrow();

    db.close();
  });
});
