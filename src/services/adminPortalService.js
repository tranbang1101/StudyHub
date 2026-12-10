const VALID_STATUSES = new Set(['active', 'inactive', 'suspended']);

function writeAudit(db, actorId, actionKey, targetType, targetId, summary, details = {}) {
  db.prepare(`
    INSERT INTO audit_logs (actor_user_id, action_key, target_type, target_id, summary, details_json)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(actorId, actionKey, targetType, String(targetId ?? ''), summary, JSON.stringify(details));
}

function getDashboard(db) {
  return {
    summary: {
      users: db.prepare('SELECT COUNT(*) AS count FROM users').get().count,
      activeUsers: db.prepare("SELECT COUNT(*) AS count FROM users WHERE status = 'active'").get().count,
      publishedCourses: db.prepare('SELECT COUNT(*) AS count FROM courses WHERE is_published = 1').get().count,
      auditEvents: db.prepare('SELECT COUNT(*) AS count FROM audit_logs').get().count
    },
    recentEvents: db.prepare(`
      SELECT a.id, a.action_key, a.target_type, a.summary, a.created_at, u.full_name AS actor_name
      FROM audit_logs a LEFT JOIN users u ON u.id = a.actor_user_id
      ORDER BY a.created_at DESC, a.id DESC LIMIT 8
    `).all()
  };
}

function listUsers(db) {
  return db.prepare(`
    SELECT u.id, u.email, u.full_name, u.status, u.created_at, r.code AS role_code, r.name AS role_name
    FROM users u JOIN roles r ON r.id = u.role_id
    ORDER BY u.created_at DESC, u.id DESC
  `).all();
}

function updateUserAccess(db, actorId, targetId, roleCode, status) {
  if (!Number.isSafeInteger(targetId) || targetId < 1) return { ok: false, reason: 'not_found' };
  if (actorId === targetId) return { ok: false, reason: 'self_change' };
  if (!VALID_STATUSES.has(status)) return { ok: false, reason: 'invalid_status' };

  return db.transaction(() => {
    const role = db.prepare('SELECT id, code FROM roles WHERE code = ?').get(roleCode);
    const target = db.prepare(`
      SELECT u.id, u.full_name, u.status, r.code AS role_code
      FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = ?
    `).get(targetId);
    if (!role || !target) return { ok: false, reason: 'not_found' };
    if (target.role_code === 'admin' && target.status === 'active' && (roleCode !== 'admin' || status !== 'active')) {
      const otherAdmins = db.prepare(`
        SELECT COUNT(*) AS count FROM users u JOIN roles r ON r.id = u.role_id
        WHERE r.code = 'admin' AND u.status = 'active' AND u.id <> ?
      `).get(targetId).count;
      if (otherAdmins === 0) return { ok: false, reason: 'last_admin' };
    }
    if (target.role_code === roleCode && target.status === status) return { ok: true, changed: false };

    db.prepare('UPDATE users SET role_id = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(role.id, status, targetId);
    writeAudit(db, actorId, 'user.access.updated', 'user', targetId, `Updated access for ${target.full_name}.`, {
      from: { role: target.role_code, status: target.status },
      to: { role: roleCode, status }
    });
    return { ok: true, changed: true };
  })();
}

function listCourses(db) {
  return db.prepare(`
    SELECT c.id, c.title, c.slug, c.is_published, c.is_demo, c.updated_at,
      u.full_name AS lecturer_name,
      (SELECT COUNT(*) FROM course_enrollments ce WHERE ce.course_id = c.id) AS learner_count
    FROM courses c LEFT JOIN users u ON u.id = c.lecturer_id
    ORDER BY c.updated_at DESC, c.id DESC
  `).all();
}

function setCoursePublished(db, actorId, courseId, isPublished) {
  return db.transaction(() => {
    const course = db.prepare('SELECT id, title, is_published FROM courses WHERE id = ?').get(courseId);
    if (!course) return false;
    const next = isPublished ? 1 : 0;
    if (course.is_published === next) return true;
    db.prepare('UPDATE courses SET is_published = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(next, courseId);
    writeAudit(db, actorId, 'course.publication.updated', 'course', courseId, `${isPublished ? 'Published' : 'Unpublished'} course ${course.title}.`, {
      from: course.is_published,
      to: next
    });
    return true;
  })();
}

function listSettings(db) {
  return db.prepare('SELECT key, value, description, updated_at FROM system_settings ORDER BY key').all();
}

function updateSetting(db, actorId, key, value) {
  if (typeof key !== 'string' || !key || typeof value !== 'string' || value.length > 2000) return false;
  return db.transaction(() => {
    const current = db.prepare('SELECT value FROM system_settings WHERE key = ?').get(key);
    if (!current) return false;
    if (current.value === value) return true;
    db.prepare('UPDATE system_settings SET value = ?, updated_at = CURRENT_TIMESTAMP WHERE key = ?').run(value, key);
    writeAudit(db, actorId, 'setting.updated', 'system_setting', key, `Updated system setting ${key}.`);
    return true;
  })();
}

function listAuditLogs(db, limit = 100) {
  const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 200);
  return db.prepare(`
    SELECT a.id, a.actor_user_id, a.action_key, a.target_type, a.target_id, a.summary, a.details_json, a.created_at,
      u.full_name AS actor_name
    FROM audit_logs a LEFT JOIN users u ON u.id = a.actor_user_id
    ORDER BY a.created_at DESC, a.id DESC LIMIT ?
  `).all(safeLimit);
}

module.exports = {
  getDashboard,
  listUsers,
  updateUserAccess,
  listCourses,
  setCoursePublished,
  listSettings,
  updateSetting,
  listAuditLogs
};
