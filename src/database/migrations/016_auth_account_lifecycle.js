/** Additive account lifecycle support; existing accounts remain verified. */
module.exports = {
  version: '016',
  name: 'auth_account_lifecycle',

  up(db) {
    db.exec(`
      ALTER TABLE users ADD COLUMN email_verified_at TEXT;
      UPDATE users
        SET email_verified_at = COALESCE(created_at, CURRENT_TIMESTAMP)
        WHERE email_verified_at IS NULL;

      CREATE TABLE auth_email_tokens (
        token_hash TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL,
        purpose TEXT NOT NULL CHECK (purpose IN ('verify_email', 'password_reset')),
        expires_at INTEGER NOT NULL,
        used_at INTEGER,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );
      CREATE INDEX idx_auth_email_tokens_user_purpose
        ON auth_email_tokens(user_id, purpose, used_at);
      CREATE INDEX idx_auth_email_tokens_expiry
        ON auth_email_tokens(expires_at, used_at);

      CREATE TABLE auth_remember_tokens (
        token_hash TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL,
        family_id TEXT NOT NULL,
        expires_at INTEGER NOT NULL,
        revoked_at TEXT,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (family_id) REFERENCES auth_session_families(id) ON DELETE CASCADE
      );
      CREATE INDEX idx_auth_remember_tokens_user
        ON auth_remember_tokens(user_id, revoked_at, expires_at);

      CREATE TABLE google_oauth_accounts (
        provider_subject TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL,
        email TEXT NOT NULL,
        linked_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );
      CREATE INDEX idx_google_oauth_accounts_user ON google_oauth_accounts(user_id);

      CREATE TABLE user_legal_acceptances (
        user_id INTEGER PRIMARY KEY,
        terms_version TEXT NOT NULL,
        privacy_version TEXT NOT NULL,
        accepted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE google_oauth_states (
        state_hash TEXT PRIMARY KEY,
        expires_at INTEGER NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX idx_google_oauth_states_expiry ON google_oauth_states(expires_at);

      CREATE TABLE google_oauth_pending (
        pending_hash TEXT PRIMARY KEY,
        provider_subject TEXT NOT NULL,
        email TEXT NOT NULL,
        full_name TEXT NOT NULL,
        expires_at INTEGER NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX idx_google_oauth_pending_expiry ON google_oauth_pending(expires_at);
    `);
  },

  down(db) {
    db.exec(`
      DROP TABLE IF EXISTS google_oauth_states;
      DROP TABLE IF EXISTS google_oauth_pending;
      DROP TABLE IF EXISTS user_legal_acceptances;
      DROP TABLE IF EXISTS google_oauth_accounts;
      DROP TABLE IF EXISTS auth_remember_tokens;
      DROP TABLE IF EXISTS auth_email_tokens;
      ALTER TABLE users DROP COLUMN email_verified_at;
    `);
  }
};
