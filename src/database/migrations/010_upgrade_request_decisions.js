/** Persist the required rejection rationale without changing existing requests. */
module.exports = {
  version: '010',
  name: 'upgrade_request_decisions',
  up(db) {
    db.exec(`
      ALTER TABLE lecturer_upgrade_requests ADD COLUMN rejection_reason TEXT;
      CREATE INDEX idx_lecturer_upgrade_status_date
        ON lecturer_upgrade_requests(status, submitted_at DESC, id DESC);
    `);
  }
};
