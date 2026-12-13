/** Isolated browser sessions with short-lived one-use Website-to-Portal handoffs. */
module.exports = {
  version: '011',
  name: 'portal_auth_handoff',

  up(db) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS auth_session_families (
        id TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        revoked_at TEXT,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_auth_session_families_user
        ON auth_session_families(user_id, revoked_at);

      CREATE TABLE IF NOT EXISTS auth_handoff_tokens (
        token_hash TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL,
        family_id TEXT NOT NULL,
        target_path TEXT NOT NULL,
        expires_at INTEGER NOT NULL,
        consumed_at INTEGER,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (family_id) REFERENCES auth_session_families(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_auth_handoff_expiry
        ON auth_handoff_tokens(expires_at, consumed_at);
    `);
  }
};
