/** Stores learner requests for admin review; never grants the Lecturer role. */
module.exports = {
  version: '009',
  name: 'lecturer_upgrade_requests',
  up(db) {
    db.exec(`
      CREATE TABLE lecturer_upgrade_requests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
        submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        reviewed_by INTEGER,
        reviewed_at TEXT,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
      );
      CREATE UNIQUE INDEX idx_lecturer_upgrade_one_pending
        ON lecturer_upgrade_requests(user_id) WHERE status='pending';
    `);
  }
};
