/** Free course assessment, learner goals and AI consultation records. */
module.exports = {
  version: '012',
  name: 'free_assessment',
  up(db) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS learner_learning_profiles (
        user_id INTEGER PRIMARY KEY,
        goals TEXT NOT NULL DEFAULT '',
        current_knowledge TEXT NOT NULL DEFAULT '',
        experience TEXT NOT NULL DEFAULT '',
        interests TEXT NOT NULL DEFAULT '',
        weekly_minutes INTEGER,
        challenges TEXT NOT NULL DEFAULT '',
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        CHECK (weekly_minutes IS NULL OR weekly_minutes BETWEEN 0 AND 10080)
      );

      CREATE TABLE IF NOT EXISTS course_assessment_questions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        course_id INTEGER NOT NULL,
        prompt TEXT NOT NULL,
        options_json TEXT NOT NULL,
        correct_option TEXT NOT NULL CHECK (correct_option IN ('a','b','c','d')),
        explanation TEXT NOT NULL DEFAULT '',
        topic TEXT NOT NULL DEFAULT '',
        difficulty TEXT NOT NULL DEFAULT 'beginner' CHECK (difficulty IN ('beginner','intermediate','advanced')),
        is_published INTEGER NOT NULL DEFAULT 0 CHECK (is_published IN (0,1)),
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_assessment_questions_course_published
        ON course_assessment_questions(course_id, is_published, id);

      CREATE TABLE IF NOT EXISTS course_assessment_attempts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        course_id INTEGER NOT NULL,
        answers_json TEXT NOT NULL,
        score INTEGER NOT NULL CHECK (score >= 0),
        total_questions INTEGER NOT NULL CHECK (total_questions > 0),
        consultation_status TEXT NOT NULL DEFAULT 'pending'
          CHECK (consultation_status IN ('pending','ready','unavailable')),
        consultation_text TEXT NOT NULL DEFAULT '',
        recommendation_course_ids_json TEXT NOT NULL DEFAULT '[]',
        submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
        CHECK (score <= total_questions)
      );

      CREATE INDEX IF NOT EXISTS idx_assessment_attempts_user_course_date
        ON course_assessment_attempts(user_id, course_id, submitted_at DESC);
    `);
  }
};
