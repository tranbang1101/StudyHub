/** One-time, expiring invitation links for trusted Lecturer candidates. */
module.exports = {
  version: '015',
  name: 'lecturer_invitations',
  up(db) {
    db.exec(`
      CREATE TABLE lecturer_invitations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT NOT NULL,
        full_name TEXT NOT NULL,
        token_hash TEXT NOT NULL UNIQUE,
        invited_by INTEGER,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        expires_at TEXT NOT NULL,
        accepted_at TEXT,
        accepted_user_id INTEGER,
        FOREIGN KEY (invited_by) REFERENCES users(id) ON DELETE SET NULL,
        FOREIGN KEY (accepted_user_id) REFERENCES users(id) ON DELETE SET NULL
      );
      CREATE INDEX idx_lecturer_invitations_email_expiry ON lecturer_invitations(email, expires_at, accepted_at);
    `);
  }
};
