/** Keep the application evidence as submitted, independent of the editable lecturer profile. */
module.exports = {
  version: '014',
  name: 'lecturer_upgrade_application_snapshot',
  up(db) {
    const columns = new Set(db.pragma('table_info(lecturer_upgrade_requests)').map((column) => column.name));
    const additions = {
      expertise: 'TEXT',
      short_bio: 'TEXT',
      education_level: 'TEXT',
      experience_summary: 'TEXT',
      portfolio_url: 'TEXT',
      cv_url: 'TEXT',
      certificates_url: 'TEXT',
      proposed_course: 'TEXT'
    };
    for (const [name, type] of Object.entries(additions)) {
      if (!columns.has(name)) db.exec(`ALTER TABLE lecturer_upgrade_requests ADD COLUMN ${name} ${type}`);
    }
  }
};
