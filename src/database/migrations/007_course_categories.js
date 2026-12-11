/** Public course discovery taxonomy. Existing course rows remain intact. */
module.exports = {
  version: '007',
  name: 'course_categories',

  up(db) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS course_categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slug TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL UNIQUE,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      ALTER TABLE courses ADD COLUMN category_id INTEGER
        REFERENCES course_categories(id) ON DELETE SET NULL;

      CREATE INDEX IF NOT EXISTS idx_courses_category_public_date
        ON courses(category_id, is_published, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_courses_public_date
        ON courses(is_published, created_at DESC, id DESC);

      INSERT OR IGNORE INTO course_categories (slug, name)
        VALUES ('ky-nang-hoc-tap', 'Kỹ năng học tập');
      INSERT OR IGNORE INTO course_categories (slug, name)
        VALUES ('doc-hieu-tai-lieu', 'Đọc hiểu tài liệu');

      UPDATE courses
      SET category_id = (SELECT id FROM course_categories WHERE slug = 'ky-nang-hoc-tap')
      WHERE slug = 'hoc-tap-chu-dong' AND category_id IS NULL;

      UPDATE courses
      SET category_id = (SELECT id FROM course_categories WHERE slug = 'doc-hieu-tai-lieu')
      WHERE slug = 'ky-nang-doc-hieu' AND category_id IS NULL;
    `);
  }
};
