const ALLOWED_MATERIAL_TYPES = new Set(['PDF', 'Word', 'PowerPoint', 'Video', 'Link']);

function normalizeText(value, maxLength) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

function validateHttpUrl(value, label) {
  const url = normalizeText(value, 2048);
  if (!url) return null;
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`${label} must be a valid http or https URL.`);
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error(`${label} must be a valid http or https URL.`);
  }
  return parsed.toString();
}

function createSlug(db, title) {
  const base = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'course';
  let slug = base;
  let suffix = 2;
  while (db.prepare('SELECT 1 FROM courses WHERE slug = ?').get(slug)) {
    slug = `${base}-${suffix}`;
    suffix += 1;
  }
  return slug;
}

function getDashboard(db, lecturerId) {
  const courses = db.prepare(`
    SELECT c.id, c.slug, c.title, c.description, c.level, c.is_published, c.updated_at,
      (SELECT COUNT(*) FROM course_enrollments ce WHERE ce.course_id = c.id) AS learner_count,
      (SELECT COUNT(*) FROM lessons l JOIN course_modules cm ON cm.id = l.module_id WHERE cm.course_id = c.id) AS lesson_count
    FROM courses c
    WHERE c.lecturer_id = ?
    ORDER BY c.updated_at DESC, c.id DESC
  `).all(lecturerId);
  return {
    courses,
    summary: {
      total: courses.length,
      published: courses.filter((course) => course.is_published).length,
      learners: courses.reduce((count, course) => count + course.learner_count, 0)
    }
  };
}

function getCourse(db, lecturerId, courseId) {
  const course = db.prepare(`
    SELECT id, slug, title, description, level, is_published, created_at, updated_at
    FROM courses WHERE id = ? AND lecturer_id = ?
  `).get(courseId, lecturerId);
  if (!course) return null;

  course.modules = db.prepare(`
    SELECT id, title, position FROM course_modules WHERE course_id = ? ORDER BY position
  `).all(course.id);
  for (const module of course.modules) {
    module.lessons = db.prepare(`
      SELECT id, title, summary, content, video_url, position
      FROM lessons WHERE module_id = ? ORDER BY position
    `).all(module.id);
  }
  course.materials = db.prepare(`
    SELECT id, title, file_label, content_type, description, resource_url
    FROM course_materials WHERE course_id = ? ORDER BY id
  `).all(course.id);
  course.learners = db.prepare(`
    SELECT u.id, u.full_name, ce.enrolled_at,
      (SELECT COUNT(*) FROM lesson_progress lp JOIN lessons l ON l.id = lp.lesson_id
       JOIN course_modules cm ON cm.id = l.module_id
       WHERE lp.user_id = u.id AND cm.course_id = c.id) AS completed_lessons
    FROM course_enrollments ce
    JOIN users u ON u.id = ce.user_id
    JOIN courses c ON c.id = ce.course_id
    WHERE c.id = ? AND c.lecturer_id = ?
    ORDER BY ce.enrolled_at DESC, u.full_name
  `).all(course.id, lecturerId);
  course.assessment = require('./assessmentService').getCourseAssessmentContent(db, lecturerId, course.id);
  return course;
}

function createCourse(db, lecturerId, input) {
  const title = normalizeText(input.title, 120);
  const description = normalizeText(input.description, 2000);
  const level = normalizeText(input.level, 40) || 'all';
  if (!title || !description) throw new Error('Course title and description are required.');

  const slug = createSlug(db, title);
  const result = db.prepare(`
    INSERT INTO courses (slug, title, description, level, lecturer_id, is_demo, is_published)
    VALUES (?, ?, ?, ?, ?, 0, 0)
  `).run(slug, title, description, level, lecturerId);
  return result.lastInsertRowid;
}

function createModule(db, lecturerId, courseId, title) {
  const name = normalizeText(title, 120);
  if (!name) throw new Error('Module title is required.');
  const owned = db.prepare('SELECT id FROM courses WHERE id = ? AND lecturer_id = ?').get(courseId, lecturerId);
  if (!owned) return null;
  const position = db.prepare('SELECT COALESCE(MAX(position), 0) + 1 AS next_position FROM course_modules WHERE course_id = ?').get(courseId).next_position;
  const result = db.prepare('INSERT INTO course_modules (course_id, title, position) VALUES (?, ?, ?)').run(courseId, name, position);
  db.prepare('UPDATE courses SET updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(courseId);
  return result.lastInsertRowid;
}

function createLesson(db, lecturerId, moduleId, input) {
  const title = normalizeText(input.title, 160);
  const summary = normalizeText(input.summary, 500);
  const content = normalizeText(input.content, 10000);
  const videoUrl = validateHttpUrl(input.videoUrl, 'Video URL');
  if (!title) throw new Error('Lesson title is required.');
  const module = db.prepare(`
    SELECT cm.id, cm.course_id FROM course_modules cm
    JOIN courses c ON c.id = cm.course_id
    WHERE cm.id = ? AND c.lecturer_id = ?
  `).get(moduleId, lecturerId);
  if (!module) return null;
  const position = db.prepare('SELECT COALESCE(MAX(position), 0) + 1 AS next_position FROM lessons WHERE module_id = ?').get(moduleId).next_position;
  const result = db.prepare(`
    INSERT INTO lessons (module_id, title, summary, content, video_url, position, is_demo)
    VALUES (?, ?, ?, ?, ?, ?, 0)
  `).run(moduleId, title, summary, content, videoUrl, position);
  db.prepare('UPDATE courses SET updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(module.course_id);
  return result.lastInsertRowid;
}

function updateLesson(db, lecturerId, lessonId, input) {
  const title = normalizeText(input.title, 160);
  const summary = normalizeText(input.summary, 500);
  const content = normalizeText(input.content, 10000);
  const videoUrl = validateHttpUrl(input.videoUrl, 'Video URL');
  if (!title) throw new Error('Lesson title is required.');
  const result = db.prepare(`
    UPDATE lessons SET title = ?, summary = ?, content = ?, video_url = ?
    WHERE id = ? AND module_id IN (
      SELECT cm.id FROM course_modules cm JOIN courses c ON c.id = cm.course_id WHERE c.lecturer_id = ?
    )
  `).run(title, summary, content, videoUrl, lessonId, lecturerId);
  return result.changes === 1;
}

function addMaterial(db, lecturerId, courseId, input) {
  const title = normalizeText(input.title, 160);
  const fileLabel = normalizeText(input.fileLabel, 120);
  const contentType = normalizeText(input.contentType, 30);
  const description = normalizeText(input.description, 500);
  const resourceUrl = validateHttpUrl(input.resourceUrl, 'Resource URL');
  if (!title || !fileLabel || !ALLOWED_MATERIAL_TYPES.has(contentType)) {
    throw new Error('Material title, label and a supported type are required.');
  }
  const owned = db.prepare('SELECT id FROM courses WHERE id = ? AND lecturer_id = ?').get(courseId, lecturerId);
  if (!owned) return null;
  const result = db.prepare(`
    INSERT INTO course_materials (course_id, title, file_label, content_type, description, is_demo, resource_url)
    VALUES (?, ?, ?, ?, ?, 0, ?)
  `).run(courseId, title, fileLabel, contentType, description, resourceUrl);
  db.prepare('UPDATE courses SET updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(courseId);
  return result.lastInsertRowid;
}

function setPublished(db, lecturerId, courseId, isPublished) {
  const result = db.prepare(`
    UPDATE courses SET is_published = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ? AND lecturer_id = ?
  `).run(isPublished ? 1 : 0, courseId, lecturerId);
  return result.changes === 1;
}

module.exports = {
  getDashboard,
  getCourse,
  createCourse,
  createModule,
  createLesson,
  updateLesson,
  addMaterial,
  setPublished
};
