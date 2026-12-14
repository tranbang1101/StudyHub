const PAGE_SIZE = 9;
const SORTS = new Set(['newest', 'course-count', 'name-asc']);
const LECTURER_QUERY_KEYS = new Set(['q', 'expertise', 'skill', 'sort', 'view', 'page', 'active', 'minCourses', 'upgradeRequested', 'upgradeError']);

class LecturerQueryError extends Error {}

function parseLecturerQuery(query) {
  for (const key of Object.keys(query)) {
    const value = query[key];
    if (!LECTURER_QUERY_KEYS.has(key)) throw new LecturerQueryError('Tham số tìm giảng viên không hợp lệ.');
    if (['expertise', 'skill'].includes(key) && (Array.isArray(value) || typeof value === 'string')) continue;
    if (typeof value !== 'string') throw new LecturerQueryError('Tham số tìm giảng viên không hợp lệ.');
  }
  if (query.q && query.q.length > 100) throw new LecturerQueryError('Giá trị tìm kiếm vượt quá độ dài cho phép.');
  for (const key of ['expertise', 'skill']) {
    const values = Array.isArray(query[key]) ? query[key] : String(query[key] || '').split(',').filter(Boolean);
    if (values.length > 5 || values.some((value) => typeof value !== 'string' || value.length > 80)) throw new LecturerQueryError('Giá trị bộ lọc vượt quá giới hạn.');
  }
  if (query.sort && !SORTS.has(query.sort)) throw new LecturerQueryError('Kiểu sắp xếp không hợp lệ.');
  if (query.view && !['grid', 'list'].includes(query.view)) throw new LecturerQueryError('Kiểu hiển thị không hợp lệ.');
  if (query.page && !/^[1-9]\d{0,4}$/.test(query.page)) throw new LecturerQueryError('Số trang không hợp lệ.');
  for (const key of ['active', 'minCourses']) if (query[key] && query[key] !== '1') throw new LecturerQueryError('Bộ lọc không hợp lệ.');
  if (query.upgradeRequested && query.upgradeRequested !== '1') throw new LecturerQueryError('Yêu cầu không hợp lệ.');
}

function filterValues(value) {
  const values = Array.isArray(value) ? value : String(value || '').split(',').filter(Boolean);
  return [...new Set(values.map((item) => item.trim()).filter(Boolean))];
}

function getPublicCourse(db, slug) {
  const course = db.prepare(`
    SELECT c.id, c.slug, c.title, c.description, c.level, c.category_id, c.is_demo, c.created_at,
      cat.name AS category_name, u.id AS lecturer_id, lp.slug AS lecturer_slug,
      lp.display_name AS lecturer_name, lp.headline AS lecturer_headline,
      lp.short_bio AS lecturer_short_bio,
      CASE WHEN lp.avatar_url LIKE 'https://%' OR lp.avatar_url LIKE '/uploads/%' THEN lp.avatar_url ELSE NULL END AS lecturer_avatar,
      (SELECT COUNT(*) FROM lessons l JOIN course_modules cm ON cm.id = l.module_id WHERE cm.course_id = c.id) AS lesson_count
    FROM courses c
    LEFT JOIN course_categories cat ON cat.id = c.category_id
    LEFT JOIN users u ON u.id = c.lecturer_id
    LEFT JOIN lecturer_public_profiles lp ON lp.user_id = u.id AND lp.is_public = 1
      AND u.status='active' AND EXISTS(SELECT 1 FROM roles r WHERE r.id=u.role_id AND r.code='lecturer')
    WHERE c.slug = ? AND c.is_published = 1
  `).get(slug);
  if (!course) return null;
  course.modules = db.prepare(`
    SELECT cm.id, cm.title, cm.position,
      (SELECT COUNT(*) FROM lessons l WHERE l.module_id = cm.id) AS lesson_count
    FROM course_modules cm WHERE cm.course_id = ? ORDER BY cm.position
  `).all(course.id);
  for (const module of course.modules) {
    module.lessons = db.prepare(`
      SELECT l.id, l.title, l.summary, l.position, l.is_preview,
        (SELECT COUNT(*) FROM course_materials m WHERE m.lesson_id = l.id) AS resource_count
      FROM lessons l WHERE l.module_id = ? ORDER BY l.position
    `).all(module.id);
  }
  course.previewMaterials = db.prepare(`
    SELECT DISTINCT m.title, m.file_label, m.content_type, m.description, m.resource_url
    FROM course_materials m
    JOIN lessons l ON l.id = m.lesson_id
    JOIN course_modules cm ON cm.id = l.module_id
    WHERE m.course_id = ? AND l.is_preview = 1 AND m.resource_url IS NOT NULL
    ORDER BY m.title COLLATE NOCASE
  `).all(course.id);
  course.reviews = [];
  course.relatedCourses = db.prepare(`
    SELECT c.id, c.slug, c.title, c.description, c.is_demo,
      cat.name AS category_name, lp.display_name AS instructor_name,
      (SELECT COUNT(*) FROM lessons l JOIN course_modules cm ON cm.id = l.module_id WHERE cm.course_id = c.id) AS lesson_count
    FROM courses c LEFT JOIN course_categories cat ON cat.id = c.category_id
    LEFT JOIN users u ON u.id = c.lecturer_id
    LEFT JOIN lecturer_public_profiles lp ON lp.user_id = u.id AND lp.is_public = 1
      AND u.status='active' AND EXISTS(SELECT 1 FROM roles r WHERE r.id=u.role_id AND r.code='lecturer')
    WHERE c.is_published = 1 AND c.id <> ? AND (c.category_id = ? OR (? IS NULL AND c.category_id IS NULL))
    ORDER BY c.updated_at DESC, c.id DESC LIMIT 3
  `).all(course.id, course.category_id || null, course.category_id || null);
  return course;
}

function getPreviewLesson(db, slug, lessonId) {
  return db.prepare(`
      SELECT l.id, l.title, l.summary, l.content,
        CASE WHEN l.video_url LIKE 'https://%' THEN l.video_url ELSE NULL END AS video_url,
        cm.title AS module_title,
      c.slug AS course_slug, c.title AS course_title
    FROM lessons l JOIN course_modules cm ON cm.id = l.module_id
    JOIN courses c ON c.id = cm.course_id
    WHERE c.slug = ? AND c.is_published = 1 AND l.id = ? AND l.is_preview = 1
  `).get(slug, lessonId) || null;
}

function getLecturers(db, query = {}) {
  parseLecturerQuery(query);
  const q = (query.q || '').trim();
  const expertise = filterValues(query.expertise);
  const skill = filterValues(query.skill);
  const sort = SORTS.has(query.sort) ? query.sort : 'newest';
  const view = query.view === 'list' ? 'list' : 'grid';
  const page = /^[1-9]\d{0,4}$/.test(String(query.page || '1')) ? Number(query.page || 1) : 1;
  const where = ['p.is_public = 1', "u.status = 'active'", "r.code = 'lecturer'"];
  const params = [];
  if (q) {
    const like = `%${q.replace(/[\\%_]/g, '\\$&')}%`;
    where.push(`(p.display_name LIKE ? ESCAPE '\\' OR p.headline LIKE ? ESCAPE '\\' OR p.short_bio LIKE ? ESCAPE '\\' OR p.biography LIKE ? ESCAPE '\\' OR EXISTS(SELECT 1 FROM lecturer_expertise e WHERE e.profile_id=p.id AND e.name LIKE ? ESCAPE '\\') OR EXISTS(SELECT 1 FROM lecturer_skills s WHERE s.profile_id=p.id AND s.name LIKE ? ESCAPE '\\'))`);
    params.push(like, like, like, like, like, like);
  }
  if (expertise.length) { where.push(`EXISTS(SELECT 1 FROM lecturer_expertise e WHERE e.profile_id=p.id AND e.name IN (${expertise.map(() => '?').join(',')}))`); params.push(...expertise); }
  if (skill.length) { where.push(`EXISTS(SELECT 1 FROM lecturer_skills s WHERE s.profile_id=p.id AND s.name IN (${skill.map(() => '?').join(',')}))`); params.push(...skill); }
  if (query.active === '1') where.push('EXISTS(SELECT 1 FROM courses c WHERE c.lecturer_id=u.id AND c.is_published=1)');
  if (query.minCourses === '1') where.push('(SELECT COUNT(*) FROM courses c WHERE c.lecturer_id=u.id AND c.is_published=1) > 0');
  const whereSql = where.join(' AND ');
  const total = db.prepare(`SELECT COUNT(*) count FROM lecturer_public_profiles p JOIN users u ON u.id=p.user_id JOIN roles r ON r.id=u.role_id WHERE ${whereSql}`).get(...params).count;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const order = sort === 'course-count' ? 'course_count DESC, p.display_name COLLATE NOCASE ASC' : sort === 'name-asc' ? 'p.display_name COLLATE NOCASE ASC' : 'p.updated_at DESC, p.id DESC';
  const lecturers = db.prepare(`
    SELECT p.id, p.slug, p.display_name, p.headline, p.short_bio,
      CASE WHEN p.avatar_url LIKE 'https://%' OR p.avatar_url LIKE '/uploads/%' THEN p.avatar_url ELSE NULL END AS avatar_url,
      (SELECT COUNT(*) FROM courses c WHERE c.lecturer_id=u.id AND c.is_published=1) AS course_count,
      (SELECT group_concat(name, ' · ') FROM lecturer_expertise e WHERE e.profile_id=p.id) AS expertise_text,
      (SELECT group_concat(name, ' · ') FROM lecturer_skills s WHERE s.profile_id=p.id) AS skills_text
    FROM lecturer_public_profiles p JOIN users u ON u.id=p.user_id JOIN roles r ON r.id=u.role_id
    WHERE ${whereSql} ORDER BY ${order} LIMIT ? OFFSET ?
  `).all(...params, PAGE_SIZE, (currentPage - 1) * PAGE_SIZE);
  const expertiseOptions = db.prepare(`SELECT DISTINCT e.name FROM lecturer_expertise e JOIN lecturer_public_profiles p ON p.id=e.profile_id JOIN users u ON u.id=p.user_id JOIN roles r ON r.id=u.role_id WHERE p.is_public=1 AND u.status='active' AND r.code='lecturer' ORDER BY e.name COLLATE NOCASE`).all().map(x => x.name);
  const skillOptions = db.prepare(`SELECT DISTINCT s.name FROM lecturer_skills s JOIN lecturer_public_profiles p ON p.id=s.profile_id JOIN users u ON u.id=p.user_id JOIN roles r ON r.id=u.role_id WHERE p.is_public=1 AND u.status='active' AND r.code='lecturer' ORDER BY s.name COLLATE NOCASE`).all().map(x => x.name);
  return { lecturers, total, totalPages, page: currentPage, pages: Array.from({ length: totalPages }, (_, i) => i + 1), expertiseOptions, skillOptions, state: { q, expertise, skill, sort, view, active: query.active === '1', minCourses: query.minCourses === '1' } };
}

function getLecturerProfile(db, slug, viewerId = 0, page = 1) {
  const profile = db.prepare(`
    SELECT p.id, p.user_id, p.slug, p.display_name, p.headline, p.short_bio, p.biography,
      CASE WHEN p.avatar_url LIKE 'https://%' OR p.avatar_url LIKE '/uploads/%' THEN p.avatar_url ELSE NULL END AS avatar_url,
      EXISTS(SELECT 1 FROM lecturer_follows f WHERE f.lecturer_id=p.user_id AND f.learner_id=?) AS is_following
    FROM lecturer_public_profiles p JOIN users u ON u.id=p.user_id JOIN roles r ON r.id=u.role_id
    WHERE p.slug=? AND p.is_public=1 AND u.status='active' AND r.code='lecturer'
  `).get(viewerId, slug);
  if (!profile) return null;
  profile.expertise = db.prepare('SELECT name FROM lecturer_expertise WHERE profile_id=? ORDER BY name COLLATE NOCASE').all(profile.id).map(x => x.name);
  profile.skills = db.prepare('SELECT name FROM lecturer_skills WHERE profile_id=? ORDER BY name COLLATE NOCASE').all(profile.id).map(x => x.name);
  profile.experiences = db.prepare(`SELECT title, organization, description, started_at, ended_at FROM lecturer_experiences WHERE profile_id=? AND is_public=1 ORDER BY COALESCE(started_at,'') DESC, id DESC`).all(profile.id);
  profile.courseTotal = db.prepare('SELECT COUNT(*) AS count FROM courses WHERE lecturer_id=? AND is_published=1').get(profile.user_id).count;
  profile.coursePages = Math.max(1, Math.ceil(profile.courseTotal / 6));
  profile.coursePage = Math.min(Math.max(1, page), profile.coursePages);
  profile.courses = db.prepare(`
    SELECT c.slug, c.title, c.description, c.is_demo, cat.name AS category_name,
      (SELECT COUNT(*) FROM lessons l JOIN course_modules cm ON cm.id=l.module_id WHERE cm.course_id=c.id) AS lesson_count,
      lp.display_name AS instructor_name
    FROM courses c LEFT JOIN course_categories cat ON cat.id=c.category_id
    JOIN users u ON u.id=c.lecturer_id LEFT JOIN lecturer_public_profiles lp ON lp.user_id=u.id AND lp.is_public=1
      AND u.status='active' AND EXISTS(SELECT 1 FROM roles r WHERE r.id=u.role_id AND r.code='lecturer')
    WHERE c.lecturer_id=? AND c.is_published=1 ORDER BY c.updated_at DESC, c.id DESC LIMIT 6 OFFSET ?
  `).all(profile.user_id, (profile.coursePage - 1) * 6);
  profile.reviews = [];
  profile.related = db.prepare(`
    SELECT DISTINCT p.slug,p.display_name,p.headline,p.short_bio,
      CASE WHEN p.avatar_url LIKE 'https://%' OR p.avatar_url LIKE '/uploads/%' THEN p.avatar_url ELSE NULL END AS avatar_url,
      (SELECT COUNT(*) FROM courses c WHERE c.lecturer_id=p.user_id AND c.is_published=1) AS course_count
    FROM lecturer_public_profiles p JOIN users u ON u.id=p.user_id JOIN roles r ON r.id=u.role_id
    WHERE p.is_public=1 AND u.status='active' AND r.code='lecturer' AND p.id<>?
      AND EXISTS(SELECT 1 FROM lecturer_expertise e WHERE e.profile_id=p.id AND e.name IN (SELECT name FROM lecturer_expertise WHERE profile_id=?))
    ORDER BY p.display_name COLLATE NOCASE LIMIT 4
  `).all(profile.id, profile.id);
  return profile;
}

function setFollow(db, learnerId, lecturerId, follow) {
  return db.transaction(() => {
    const visible = db.prepare(`SELECT p.user_id FROM lecturer_public_profiles p JOIN users u ON u.id=p.user_id JOIN roles r ON r.id=u.role_id WHERE p.user_id=? AND p.is_public=1 AND u.status='active' AND r.code='lecturer'`).get(lecturerId);
    if (!visible) return false;
    if (follow) db.prepare('INSERT OR IGNORE INTO lecturer_follows(learner_id,lecturer_id) VALUES(?,?)').run(learnerId, lecturerId);
    else db.prepare('DELETE FROM lecturer_follows WHERE learner_id=? AND lecturer_id=?').run(learnerId, lecturerId);
    return true;
  })();
}

const UPGRADE_REQUEST_COOLDOWN_DAYS = 7;
const UPGRADE_TEXT_LIMITS = { expertise: 500, shortBio: 1000, educationLevel: 250, experienceSummary: 2000, proposedCourse: 2000 };

function getLecturerUpgradeRequestStatus(db, learnerId) {
  const latest = db.prepare(`
    SELECT id, status, submitted_at, reviewed_at, rejection_reason,
      CASE WHEN status='rejected' AND reviewed_at IS NOT NULL
        THEN datetime(reviewed_at, '+${UPGRADE_REQUEST_COOLDOWN_DAYS} days') ELSE NULL END AS cooldown_until,
      CASE WHEN status='rejected' AND reviewed_at IS NOT NULL AND
        datetime('now') < datetime(reviewed_at, '+${UPGRADE_REQUEST_COOLDOWN_DAYS} days')
        THEN 1 ELSE 0 END AS cooling_down
    FROM lecturer_upgrade_requests WHERE user_id=? ORDER BY id DESC LIMIT 1
  `).get(learnerId);
  return latest || null;
}

function normalizeUpgradeApplication(input = {}) {
  const fields = {};
  for (const [key, maxLength] of Object.entries(UPGRADE_TEXT_LIMITS)) {
    const value = typeof input[key] === 'string' ? input[key].trim() : '';
    if (value.length < 2 || value.length > maxLength) return { ok: false, reason: 'invalid_application' };
    fields[key] = value;
  }
  for (const key of ['portfolioUrl', 'cvUrl', 'certificatesUrl']) {
    const value = typeof input[key] === 'string' ? input[key].trim() : '';
    if (value.length > 500) return { ok: false, reason: 'invalid_application' };
    if (value) {
      try {
        const url = new URL(value);
        if (url.protocol !== 'https:' || !url.hostname.includes('.')) return { ok: false, reason: 'invalid_application' };
      } catch { return { ok: false, reason: 'invalid_application' }; }
    }
    fields[key] = value || null;
  }
  return { ok: true, fields };
}

function submitLecturerUpgradeRequest(db, learnerId, input) {
  const application = normalizeUpgradeApplication(input);
  if (!application.ok) return application;
  return db.transaction(() => {
    const learner = db.prepare(`SELECT u.id FROM users u JOIN roles r ON r.id=u.role_id WHERE u.id=? AND r.code='learner' AND u.status='active'`).get(learnerId);
    if (!learner) return { ok: false, reason: 'account_ineligible' };
    const latest = getLecturerUpgradeRequestStatus(db, learnerId);
    if (latest?.status === 'pending') return { ok: false, reason: 'pending' };
    if (latest?.cooling_down) return { ok: false, reason: 'cooldown', cooldownUntil: latest.cooldown_until };
    const f = application.fields;
    db.prepare(`INSERT INTO lecturer_upgrade_requests
      (user_id,status,expertise,short_bio,education_level,experience_summary,portfolio_url,cv_url,certificates_url,proposed_course)
      VALUES(?,'pending',?,?,?,?,?,?,?,?)`).run(learnerId, f.expertise, f.shortBio, f.educationLevel,
      f.experienceSummary, f.portfolioUrl, f.cvUrl, f.certificatesUrl, f.proposedCourse);
    return { ok: true };
  }).immediate();
}

module.exports = { PAGE_SIZE, LecturerQueryError, UPGRADE_REQUEST_COOLDOWN_DAYS, getPublicCourse, getPreviewLesson, getLecturers, getLecturerProfile, setFollow, getLecturerUpgradeRequestStatus, submitLecturerUpgradeRequest };
