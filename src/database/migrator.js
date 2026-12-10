const fs = require('fs');
const path = require('path');
const { createConnection } = require('./connection');

const MIGRATIONS_DIR = path.join(__dirname, 'migrations');
const SEEDS_DIR = path.join(__dirname, 'seeds');

/**
 * Load sorted JavaScript module files from a directory.
 *
 * @param {string} dirPath
 * @returns {Array<object>}
 */
function loadModules(dirPath) {
  if (!fs.existsSync(dirPath)) {
    return [];
  }

  return fs
    .readdirSync(dirPath)
    .filter((file) => file.endsWith('.js'))
    .sort()
    .map((file) => require(path.join(dirPath, file)));
}

/**
 * Ensure tracking tables exist before applying migrations or seeds.
 *
 * @param {import('better-sqlite3').Database} db
 */
function ensureTrackingTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS seed_history (
      version TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

/**
 * Run pending migrations safely inside transactions without deleting existing data.
 *
 * @param {import('better-sqlite3').Database} db
 * @returns {string[]} List of newly applied migration versions
 */
function runMigrations(db) {
  ensureTrackingTables(db);
  const migrations = loadModules(MIGRATIONS_DIR);
  const checkStmt = db.prepare('SELECT version FROM schema_migrations WHERE version = ?');
  const recordStmt = db.prepare('INSERT INTO schema_migrations (version, name) VALUES (?, ?)');
  const applied = [];

  for (const migration of migrations) {
    const exists = checkStmt.get(migration.version);
    if (exists) {
      continue;
    }

    const applyTx = db.transaction(() => {
      migration.up(db);
      recordStmt.run(migration.version, migration.name);
    });

    applyTx();
    applied.push(migration.version);
  }

  return applied;
}

/**
 * Run pending idempotent seeds inside transactions.
 *
 * @param {import('better-sqlite3').Database} db
 * @returns {string[]} List of newly applied seed versions
 */
function runSeeds(db) {
  ensureTrackingTables(db);
  const seeds = loadModules(SEEDS_DIR);
  const checkStmt = db.prepare('SELECT version FROM seed_history WHERE version = ?');
  const recordStmt = db.prepare('INSERT INTO seed_history (version, name) VALUES (?, ?)');
  const applied = [];

  for (const seed of seeds) {
    const exists = checkStmt.get(seed.version);
    if (exists) {
      continue;
    }

    const applyTx = db.transaction(() => {
      seed.run(db);
      recordStmt.run(seed.version, seed.name);
    });

    applyTx();
    applied.push(seed.version);
  }

  return applied;
}

/**
 * Initialize a database instance or path, running pending migrations and seeds.
 *
 * @param {string | import('better-sqlite3').Database} dbOrPath
 * @returns {{ db: import('better-sqlite3').Database, appliedMigrations: string[], appliedSeeds: string[] }}
 */
function initializeDatabase(dbOrPath) {
  const db = typeof dbOrPath === 'string' ? createConnection(dbOrPath) : dbOrPath;
  const appliedMigrations = runMigrations(db);
  const appliedSeeds = runSeeds(db);

  return {
    db,
    appliedMigrations,
    appliedSeeds
  };
}

module.exports = {
  ensureTrackingTables,
  runMigrations,
  runSeeds,
  initializeDatabase
};
