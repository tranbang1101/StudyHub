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
      pendingLecturerRequests: db.prepare("SELECT COUNT(*) AS count FROM lecturer_upgrade_requests WHERE status='pending'").get().count,
      auditEvents: db.prepare('SELECT COUNT(*) AS count FROM audit_logs').get().count
    },
    recentEvents: db.prepare(`
      SELECT a.id, a.action_key, a.target_type, a.summary, a.created_at, u.full_name AS actor_name
      FROM audit_logs a LEFT JOIN users u ON u.id = a.actor_user_id
      ORDER BY a.created_at DESC, a.id DESC LIMIT 8
    `).all()
  };
}

const REQUEST_PAGE_SIZE = 10;
const REQUEST_STATUSES = new Set(['pending', 'approved', 'rejected']);
const REQUEST_SORTS = new Set(['newest', 'oldest']);

class LecturerRequestQueryError extends Error {}

function parseLecturerRequestQuery(query = {}) {
  const allowed = new Set(['q', 'status', 'sort', 'page', 'success', 'error']);
  for (const [key, value] of Object.entries(query)) {
    if (!allowed.has(key) || typeof value !== 'string') throw new LecturerRequestQueryError('Invalid request filter.');
  }
  const q = (query.q || '').trim();
  const status = query.status || '';
  const sort = query.sort || 'newest';
  const pageValue = query.page || '1';
  if (q.length > 100) throw new LecturerRequestQueryError('Search text must not exceed 100 characters.');
  if (status && !REQUEST_STATUSES.has(status)) throw new LecturerRequestQueryError('Invalid request status.');
  if (!REQUEST_SORTS.has(sort)) throw new LecturerRequestQueryError('Invalid sort order.');
  if (!/^[1-9]\d{0,4}$/.test(pageValue)) throw new LecturerRequestQueryError('Invalid page number.');
  if (query.success && !['approved', 'rejected'].includes(query.success)) throw new LecturerRequestQueryError('Invalid action result.');
  if (query.error && !['not_pending', 'account_ineligible', 'reason_required', 'invalid_reason'].includes(query.error)) throw new LecturerRequestQueryError('Invalid action result.');
  return { q, status, sort, page: Number(pageValue), success: query.success || '', error: query.error || '' };
}

function getLecturerRequestSummary(db) {
  const rows = db.prepare('SELECT status, COUNT(*) AS count FROM lecturer_upgrade_requests GROUP BY status').all();
  const summary = { pending: 0, approved: 0, rejected: 0, total: 0 };
  for (const row of rows) {
    if (Object.hasOwn(summary, row.status)) summary[row.status] = row.count;
    summary.total += row.count;
  }
  return summary;
}

function listLecturerUpgradeRequests(db, rawQuery = {}) {
  const state = parseLecturerRequestQuery(rawQuery);
  const clauses = [];
  const params = [];
  if (state.status) { clauses.push('request.status = ?'); params.push(state.status); }
  if (state.q) {
    const term = `%${state.q.replace(/[\\%_]/g, '\\$&')}%`;
    clauses.push("(user.full_name LIKE ? ESCAPE '\\' OR user.email LIKE ? ESCAPE '\\')");
    params.push(term, term);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const total = db.prepare(`SELECT COUNT(*) AS count FROM lecturer_upgrade_requests request JOIN users user ON user.id=request.user_id ${where}`).get(...params).count;
  const totalPages = Math.max(1, Math.ceil(total / REQUEST_PAGE_SIZE));
  const page = Math.min(state.page, totalPages);
  const order = state.sort === 'oldest' ? 'request.submitted_at ASC, request.id ASC' : 'request.submitted_at DESC, request.id DESC';
  const requests = db.prepare(`
    SELECT request.id, request.status, request.submitted_at, request.reviewed_at, request.rejection_reason,
      user.id AS user_id, user.full_name, user.email, user.status AS user_status,
      CASE WHEN avatar.avatar_url LIKE 'https://%' OR avatar.avatar_url LIKE '/uploads/%' THEN avatar.avatar_url ELSE NULL END AS avatar_url
    FROM lecturer_upgrade_requests request
    JOIN users user ON user.id=request.user_id
    LEFT JOIN user_profiles avatar ON avatar.user_id=user.id
    ${where}
    ORDER BY ${order} LIMIT ? OFFSET ?
  `).all(...params, REQUEST_PAGE_SIZE, (page - 1) * REQUEST_PAGE_SIZE);
  return {
    requests,
    summary: getLecturerRequestSummary(db),
    total,
    totalPages,
    page,
    pages: Array.from({ length: totalPages }, (_, index) => index + 1),
    state
  };
}

function getLecturerUpgradeRequest(db, requestId) {
  return db.prepare(`
    SELECT request.id, request.status, request.submitted_at, request.reviewed_by, request.reviewed_at,
      request.rejection_reason, user.id AS user_id, user.full_name, user.email,
      user.status AS user_status, role.code AS role_code,
      CASE WHEN avatar.avatar_url LIKE 'https://%' OR avatar.avatar_url LIKE '/uploads/%' THEN avatar.avatar_url ELSE NULL END AS avatar_url
    FROM lecturer_upgrade_requests request
    JOIN users user ON user.id=request.user_id
    JOIN roles role ON role.id=user.role_id
    LEFT JOIN user_profiles avatar ON avatar.user_id=user.id
    WHERE request.id=?
  `).get(requestId) || null;
}

function requestNotification(db, userId, status, rejectionReason = '') {
  const approved = status === 'approved';
  db.prepare(`INSERT INTO notifications(user_id,type,title,message,target_url) VALUES(?,?,?,?,?)`).run(
    userId,
    'lecturer_upgrade',
    approved ? 'Yêu cầu giảng viên đã được duyệt' : 'Yêu cầu giảng viên đã bị từ chối',
    approved ? 'Tài khoản của bạn đã được chuyển sang vai trò giảng viên.' : `Yêu cầu giảng viên đã bị từ chối. Lý do: ${rejectionReason}`,
    approved ? '/lecturer' : '/portal/notifications'
  );
}

function decideLecturerUpgradeRequest(db, adminId, requestId, decision, reason = '') {
  if (!Number.isSafeInteger(requestId) || requestId < 1) return { ok: false, reason: 'not_found' };
  if (!['approve', 'reject'].includes(decision)) return { ok: false, reason: 'invalid_decision' };
  const rejectionReason = typeof reason === 'string' ? reason.trim() : '';
  if (decision === 'reject' && !rejectionReason) return { ok: false, reason: 'reason_required' };
  if (rejectionReason.length > 1000) return { ok: false, reason: 'invalid_reason' };

  let rolledBackConflict = false;
  try {
    const result = db.transaction(() => {
      const request = db.prepare(`
        SELECT request.id, request.status, request.user_id, user.status AS user_status,
          user.role_id, role.code AS role_code
        FROM lecturer_upgrade_requests request
        JOIN users user ON user.id=request.user_id JOIN roles role ON role.id=user.role_id
        WHERE request.id=?
      `).get(requestId);
      if (!request) return { ok: false, reason: 'not_found' };
      if (request.status !== 'pending') return { ok: false, reason: 'not_pending', status: request.status };
      if (request.user_status !== 'active' || request.role_code !== 'learner') return { ok: false, reason: 'account_ineligible' };

      const nextStatus = decision === 'approve' ? 'approved' : 'rejected';
      if (decision === 'approve') {
        const lecturerRole = db.prepare("SELECT id FROM roles WHERE code='lecturer'").get();
        if (!lecturerRole) throw new Error('Lecturer role is not configured.');
        const changed = db.prepare(`UPDATE users SET role_id=?, updated_at=CURRENT_TIMESTAMP WHERE id=? AND role_id=? AND status='active'`)
          .run(lecturerRole.id, request.user_id, request.role_id);
        if (changed.changes !== 1) return { ok: false, reason: 'account_ineligible' };
      }

      const updated = db.prepare(`
        UPDATE lecturer_upgrade_requests
        SET status=?, reviewed_by=?, reviewed_at=CURRENT_TIMESTAMP, rejection_reason=?
        WHERE id=? AND status='pending'
      `).run(nextStatus, adminId, decision === 'reject' ? rejectionReason : null, requestId);
      if (updated.changes !== 1) {
        rolledBackConflict = true;
        throw new Error('Lecturer request was already processed.');
      }

      writeAudit(db, adminId, `lecturer_upgrade.${nextStatus}`, 'lecturer_upgrade_request', requestId,
        `${nextStatus === 'approved' ? 'Approved' : 'Rejected'} lecturer upgrade request ${requestId}.`,
        { userId: request.user_id, status: nextStatus });
      requestNotification(db, request.user_id, nextStatus, decision === 'reject' ? rejectionReason : '');
      return { ok: true, status: nextStatus, userId: request.user_id };
    }).immediate();
    return result;
  } catch (error) {
    if (rolledBackConflict) return { ok: false, reason: 'not_pending' };
    throw error;
  }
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
  listAuditLogs,
  parseLecturerRequestQuery,
  getLecturerRequestSummary,
  listLecturerUpgradeRequests,
  getLecturerUpgradeRequest,
  decideLecturerUpgradeRequest
};
