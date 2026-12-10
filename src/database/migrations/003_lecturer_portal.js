/** Ownership and teaching metadata for lecturer-managed courses. */
module.exports = {
  version: '003',
  name: 'lecturer_portal',

  up(db) {
    db.exec(`
      ALTER TABLE courses ADD COLUMN lecturer_id INTEGER
        REFERENCES users(id) ON DELETE SET NULL;
      ALTER TABLE lessons ADD COLUMN video_url TEXT;
      ALTER TABLE course_materials ADD COLUMN resource_url TEXT;

      CREATE INDEX IF NOT EXISTS idx_courses_lecturer ON courses(lecturer_id, updated_at DESC);
    `);
  }
};
