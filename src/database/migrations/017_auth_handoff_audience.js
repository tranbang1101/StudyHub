/** Bind one-use Portal handoffs to their configured audience and client. */
module.exports = {
  version: '017',
  name: 'auth_handoff_audience',

  up(db) {
    const columns = new Set(db.prepare('PRAGMA table_info(auth_handoff_tokens)').all().map((column) => column.name));
    if (!columns.has('audience')) {
      db.exec("ALTER TABLE auth_handoff_tokens ADD COLUMN audience TEXT NOT NULL DEFAULT ''");
    }
    if (!columns.has('client_id')) {
      db.exec("ALTER TABLE auth_handoff_tokens ADD COLUMN client_id TEXT NOT NULL DEFAULT ''");
    }
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_auth_handoff_audience_client_expiry
        ON auth_handoff_tokens(audience, client_id, expires_at, consumed_at);
    `);
  }
};
