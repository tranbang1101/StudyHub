/** Persist learner consent for assessment context sent to the configured AI provider. */
module.exports = {
  version: '013',
  name: 'assessment_ai_consent',
  up(db) {
    const columns = db.pragma('table_info(course_assessment_attempts)');
    if (!columns.some((column) => column.name === 'ai_consented_at')) {
      db.exec('ALTER TABLE course_assessment_attempts ADD COLUMN ai_consented_at TEXT');
    }
  }
};
