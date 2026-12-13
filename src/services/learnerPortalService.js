const { MIN_QUESTIONS } = require('./assessmentService');

function getDashboard(db, userId) {
  const enrolledCourses = db.prepare(`
    SELECT c.id, c.slug, c.title, c.description, c.is_demo, ce.enrolled_at,
      (SELECT COUNT(*) FROM lessons l JOIN course_modules cm ON cm.id = l.module_id WHERE cm.course_id = c.id) AS lesson_count,
      (SELECT COUNT(*) FROM lesson_progress lp JOIN lessons l ON l.id = lp.lesson_id JOIN course_modules cm ON cm.id = l.module_id WHERE cm.course_id = c.id AND lp.user_id = ce.user_id) AS completed_count
    FROM course_enrollments ce
    JOIN courses c ON c.id = ce.course_id
    WHERE ce.user_id = ?
    ORDER BY ce.enrolled_at DESC, c.title
  `).all(userId);

  const availableCourses = db.prepare(`
    SELECT c.id, c.slug, c.title, c.description, c.is_demo,
      (SELECT COUNT(*) FROM lessons l JOIN course_modules cm ON cm.id = l.module_id WHERE cm.course_id = c.id) AS lesson_count
    FROM courses c
    WHERE c.is_published = 1
      AND NOT EXISTS (SELECT 1 FROM course_enrollments ce WHERE ce.course_id = c.id AND ce.user_id = ?)
    ORDER BY c.title
  `).all(userId);

  const summary = db.prepare(`
    SELECT
      (SELECT COUNT(*) FROM course_enrollments WHERE user_id = ?) AS enrolled_courses,
      (SELECT COUNT(*) FROM lesson_progress WHERE user_id = ?) AS completed_lessons,
      (SELECT COUNT(*) FROM notifications WHERE user_id = ? AND read_at IS NULL) AS unread_notifications
  `).get(userId, userId, userId);

  return { enrolledCourses, availableCourses, summary };
}

function getCourses(db, userId) {
  return getDashboard(db, userId);
}

function getCourse(db, slug, userId) {
  const course = db.prepare(`
    SELECT c.*, EXISTS(
      SELECT 1 FROM course_enrollments ce WHERE ce.course_id = c.id AND ce.user_id = ?
    ) AS is_enrolled
    FROM courses c
    WHERE c.slug = ? AND c.is_published = 1
  `).get(userId, slug);
  if (!course) return null;

  const modules = db.prepare('SELECT id, title, position FROM course_modules WHERE course_id = ? ORDER BY position').all(course.id);
  for (const module of modules) {
    module.lessons = db.prepare(`
      SELECT l.id, l.title, l.summary, l.position,
        EXISTS (SELECT 1 FROM lesson_progress lp WHERE lp.lesson_id = l.id AND lp.user_id = ?) AS is_completed
      FROM lessons l
      WHERE l.module_id = ?
      ORDER BY l.position
    `).all(userId, module.id);
  }

  const materials = db.prepare(`
    SELECT m.id, m.title, m.file_label, m.content_type, m.description, m.resource_url, m.is_demo,
      EXISTS (SELECT 1 FROM knowledge_library_items ki WHERE ki.material_id = m.id AND ki.user_id = ?) AS is_saved
    FROM course_materials m
    WHERE m.course_id = ?
    ORDER BY m.title
  `).all(userId, course.id);

  return { ...course, modules, materials };
}

function getLesson(db, slug, lessonId, userId) {
  const lesson = db.prepare(`
      SELECT l.id, l.title, l.summary, l.content, l.video_url, l.is_demo,
      cm.title AS module_title, c.id AS course_id, c.slug AS course_slug, c.title AS course_title, c.is_demo AS course_is_demo,
      EXISTS (SELECT 1 FROM lesson_progress lp WHERE lp.lesson_id = l.id AND lp.user_id = ?) AS is_completed
    FROM lessons l
    JOIN course_modules cm ON cm.id = l.module_id
    JOIN courses c ON c.id = cm.course_id
    JOIN course_enrollments ce ON ce.course_id = c.id AND ce.user_id = ?
    WHERE c.slug = ? AND l.id = ? AND c.is_published = 1
  `).get(userId, userId, slug, lessonId);
  if (!lesson) return null;

  lesson.materials = db.prepare(`
    SELECT m.id, m.title, m.file_label, m.content_type, m.description, m.resource_url, m.is_demo,
      EXISTS (SELECT 1 FROM knowledge_library_items ki WHERE ki.material_id = m.id AND ki.user_id = ?) AS is_saved
    FROM course_materials m
    WHERE m.lesson_id = ?
    ORDER BY m.title
  `).all(userId, lessonId);
  return lesson;
}

function createNotification(db, userId, type, title, message, targetUrl) {
  db.prepare(`
    INSERT INTO notifications (user_id, type, title, message, target_url)
    VALUES (?, ?, ?, ?, ?)
  `).run(userId, type, title, message, targetUrl);
}

function enrollCourse(db, userId, slug) {
  return db.transaction(() => {
    const course = db.prepare('SELECT id, title, slug FROM courses WHERE slug = ? AND is_published = 1').get(slug);
    if (!course) return null;
    const existing = db.prepare('SELECT id FROM course_enrollments WHERE user_id=? AND course_id=?').get(userId, course.id);
    if (existing) return { course, created: false, alreadyEnrolled: true };
    const hasAssessment = db.prepare(`SELECT 1 FROM course_assessment_attempts aa WHERE aa.user_id=? AND aa.course_id=?
      AND aa.total_questions=(SELECT COUNT(*) FROM course_assessment_questions q WHERE q.course_id=aa.course_id AND q.is_published=1)
      AND aa.total_questions>=? LIMIT 1`).get(userId, course.id, MIN_QUESTIONS);
    if (!hasAssessment) return { course, created: false, requiresAssessment: true };
    const result = db.prepare('INSERT OR IGNORE INTO course_enrollments (user_id, course_id) VALUES (?, ?)').run(userId, course.id);
    if (result.changes) {
      createNotification(db, userId, 'course', 'Đã tham gia khóa học', `Bạn đã tham gia khóa học “${course.title}”.`, `/portal/courses/${course.slug}`);
    }
    return { course, created: result.changes === 1, alreadyEnrolled: false };
  })();
}

function completeLesson(db, userId, slug, lessonId) {
  return db.transaction(() => {
    const lesson = db.prepare(`
      SELECT l.id, l.title, c.title AS course_title, c.slug
      FROM lessons l
      JOIN course_modules cm ON cm.id = l.module_id
      JOIN courses c ON c.id = cm.course_id
      JOIN course_enrollments ce ON ce.course_id = c.id AND ce.user_id = ?
      WHERE c.slug = ? AND l.id = ? AND c.is_published = 1
    `).get(userId, slug, lessonId);
    if (!lesson) return null;

    const result = db.prepare('INSERT OR IGNORE INTO lesson_progress (user_id, lesson_id) VALUES (?, ?)').run(userId, lesson.id);
    if (result.changes) {
      createNotification(db, userId, 'progress', 'Bài học đã hoàn thành', `Bạn đã hoàn thành “${lesson.title}”.`, `/portal/courses/${lesson.slug}`);
    }
    return { lesson, created: result.changes === 1 };
  })();
}

function getLibrary(db, userId) {
  return db.prepare(`
    SELECT ki.id AS library_item_id, ki.added_at, m.id AS material_id, m.title, m.file_label,
      m.content_type, m.description, m.resource_url, m.is_demo, c.slug AS course_slug, c.title AS course_title
    FROM knowledge_library_items ki
    JOIN course_materials m ON m.id = ki.material_id
    JOIN courses c ON c.id = m.course_id
    JOIN course_enrollments ce ON ce.course_id = c.id AND ce.user_id = ki.user_id
    WHERE ki.user_id = ?
    ORDER BY ki.added_at DESC, m.title
  `).all(userId);
}

function saveMaterial(db, userId, materialId) {
  return db.transaction(() => {
    const material = db.prepare(`
      SELECT m.id, m.title, c.slug, c.title AS course_title
      FROM course_materials m
      JOIN courses c ON c.id = m.course_id
      JOIN course_enrollments ce ON ce.course_id = c.id AND ce.user_id = ?
      WHERE m.id = ? AND c.is_published = 1
    `).get(userId, materialId);
    if (!material) return null;
    const result = db.prepare('INSERT OR IGNORE INTO knowledge_library_items (user_id, material_id) VALUES (?, ?)').run(userId, material.id);
    return { material, created: result.changes === 1 };
  })();
}

function removeLibraryItem(db, userId, libraryItemId) {
  return db.prepare('DELETE FROM knowledge_library_items WHERE id = ? AND user_id = ?').run(libraryItemId, userId).changes === 1;
}

function getStudyGroups(db, userId) {
  return db.prepare(`
    SELECT g.id, g.slug, g.title, g.description, g.is_demo, g.is_open,
      EXISTS (SELECT 1 FROM study_group_memberships gm WHERE gm.group_id = g.id AND gm.user_id = ?) AS is_member
    FROM study_groups g
    WHERE g.is_open = 1
    ORDER BY g.title
  `).all(userId);
}

function joinStudyGroup(db, userId, slug) {
  return db.transaction(() => {
    const group = db.prepare('SELECT id, slug, title FROM study_groups WHERE slug = ? AND is_open = 1').get(slug);
    if (!group) return null;
    const result = db.prepare('INSERT OR IGNORE INTO study_group_memberships (user_id, group_id) VALUES (?, ?)').run(userId, group.id);
    if (result.changes) {
      createNotification(db, userId, 'group', 'Bạn đã tham gia nhóm học', `Bạn đã tham gia nhóm “${group.title}”.`, '/portal/groups');
    }
    return { group, created: result.changes === 1 };
  })();
}

function getNotifications(db, userId) {
  return db.prepare(`
    SELECT id, type, title, message, target_url, read_at, created_at
    FROM notifications
    WHERE user_id = ?
    ORDER BY created_at DESC, id DESC
  `).all(userId);
}

function markNotificationRead(db, userId, notificationId) {
  return db.prepare(`
    UPDATE notifications SET read_at = CURRENT_TIMESTAMP
    WHERE id = ? AND user_id = ? AND read_at IS NULL
  `).run(notificationId, userId).changes === 1;
}

module.exports = {
  getDashboard,
  getCourses,
  getCourse,
  getLesson,
  enrollCourse,
  completeLesson,
  getLibrary,
  saveMaterial,
  removeLibraryItem,
  getStudyGroups,
  joinStudyGroup,
  getNotifications,
  markNotificationRead
};
