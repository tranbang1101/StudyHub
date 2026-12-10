/** Persist Express sessions in SQLite so production does not use MemoryStore. */
module.exports = {
  version: '006',
  name: 'sqlite_sessions',

  up(db) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS sessions (
        sid TEXT PRIMARY KEY,
        data TEXT NOT NULL,
        expires_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);
    `);
  }
};
