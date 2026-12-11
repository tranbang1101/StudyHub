/** Public lecturer opt-in data, follows, and explicit lesson preview permission. */
module.exports = {
  version: '008',
  name: 'public_lecturers_and_previews',
  up(db) {
    db.exec(`
      ALTER TABLE lessons ADD COLUMN is_preview INTEGER NOT NULL DEFAULT 0 CHECK (is_preview IN (0, 1));

      CREATE TABLE lecturer_public_profiles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL UNIQUE,
        slug TEXT NOT NULL UNIQUE,
        display_name TEXT NOT NULL,
        headline TEXT NOT NULL DEFAULT '',
        short_bio TEXT NOT NULL DEFAULT '',
        biography TEXT NOT NULL DEFAULT '',
        avatar_url TEXT,
        is_public INTEGER NOT NULL DEFAULT 0 CHECK (is_public IN (0, 1)),
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );
      CREATE TABLE lecturer_expertise (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        profile_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        FOREIGN KEY (profile_id) REFERENCES lecturer_public_profiles(id) ON DELETE CASCADE,
        UNIQUE (profile_id, name)
      );
      CREATE TABLE lecturer_skills (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        profile_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        FOREIGN KEY (profile_id) REFERENCES lecturer_public_profiles(id) ON DELETE CASCADE,
        UNIQUE (profile_id, name)
      );
      CREATE TABLE lecturer_experiences (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        profile_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        organization TEXT NOT NULL DEFAULT '',
        description TEXT NOT NULL DEFAULT '',
        started_at TEXT,
        ended_at TEXT,
        is_public INTEGER NOT NULL DEFAULT 0 CHECK (is_public IN (0, 1)),
        FOREIGN KEY (profile_id) REFERENCES lecturer_public_profiles(id) ON DELETE CASCADE
      );
      CREATE TABLE lecturer_follows (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        learner_id INTEGER NOT NULL,
        lecturer_id INTEGER NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (learner_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (lecturer_id) REFERENCES users(id) ON DELETE CASCADE,
        CHECK (learner_id <> lecturer_id),
        UNIQUE (learner_id, lecturer_id)
      );
      CREATE INDEX idx_lecturer_public_profiles_public ON lecturer_public_profiles(is_public, updated_at DESC);
      CREATE INDEX idx_lecturer_expertise_name ON lecturer_expertise(name COLLATE NOCASE);
      CREATE INDEX idx_lecturer_skills_name ON lecturer_skills(name COLLATE NOCASE);
      CREATE INDEX idx_lecturer_follows_target ON lecturer_follows(lecturer_id);
    `);
  }
};
