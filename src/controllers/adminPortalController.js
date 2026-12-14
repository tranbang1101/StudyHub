const portal = require('../services/adminPortalService');

function parseId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function renderDashboard(req, res, next) {
  try {
    res.render('admin/dashboard', { title: 'Admin Portal - StudyHub', ...portal.getDashboard(req.app.locals.db) });
  } catch (error) { next(error); }
}

function renderUsers(req, res, next) {
  try {
    res.render('admin/users', {
      title: 'User management - StudyHub',
      users: portal.listUsers(req.app.locals.db),
      notice: req.query.saved === '1' ? 'User access was updated.' : '',
      error: req.query.error || '',
      inviteError: req.query.inviteError || ''
    });
  } catch (error) { next(error); }
}

function createLecturerInvitation(req, res, next) {
  try {
    const result = portal.createLecturerInvitation(req.app.locals.db, req.currentUser.id, req.body);
    if (!result.ok) return res.redirect(`/admin/users?inviteError=${encodeURIComponent(result.reason)}`);
    const inviteUrl = new URL(`/lecturer-invitations/${result.token}`, req.app.locals.config.publicAppUrl).toString();
    res.set('Referrer-Policy', 'no-referrer');
    return res.render('admin/lecturer-invitation-created', {
      title: 'Lời mời giảng viên đã tạo — StudyHub', invitation: result, inviteUrl
    });
  } catch (error) { return next(error); }
}

function updateUserAccess(req, res, next) {
  const targetId = parseId(req.params.userId);
  if (!targetId) return res.sendStatus(404);
  try {
    const result = portal.updateUserAccess(req.app.locals.db, req.currentUser.id, targetId, req.body.roleCode, req.body.status, req.body.reason);
    if (!result.ok) {
      if (result.reason === 'not_found') return res.sendStatus(404);
      return res.redirect(`/admin/users?error=${encodeURIComponent(result.reason)}`);
    }
    return res.redirect('/admin/users?saved=1');
  } catch (error) { return next(error); }
}

function renderCourses(req, res, next) {
  try {
    res.render('admin/courses', {
      title: 'Course management - StudyHub',
      courses: portal.listCourses(req.app.locals.db),
      notice: req.query.saved === '1' ? 'Course visibility was updated.' : ''
    });
  } catch (error) { next(error); }
}

function setCoursePublished(req, res, next) {
  const courseId = parseId(req.params.courseId);
  if (!courseId) return res.sendStatus(404);
  try {
    const updated = portal.setCoursePublished(req.app.locals.db, req.currentUser.id, courseId, req.body.action === 'publish');
    if (!updated) return res.sendStatus(404);
    return res.redirect('/admin/courses?saved=1');
  } catch (error) { return next(error); }
}

function renderSettings(req, res, next) {
  try {
    res.render('admin/settings', {
      title: 'System settings - StudyHub',
      settings: portal.listSettings(req.app.locals.db),
      notice: req.query.saved === '1' ? 'System setting was updated.' : '',
      error: req.query.error === 'invalid' ? 'Only existing settings and values up to 2,000 characters can be saved.' : ''
    });
  } catch (error) { next(error); }
}

function updateSetting(req, res, next) {
  try {
    const updated = portal.updateSetting(req.app.locals.db, req.currentUser.id, req.params.key, req.body.value);
    if (!updated) return res.redirect('/admin/settings?error=invalid');
    return res.redirect('/admin/settings?saved=1');
  } catch (error) { return next(error); }
}

function renderAuditLogs(req, res, next) {
  try {
    res.render('admin/audit', { title: 'Audit log - StudyHub', events: portal.listAuditLogs(req.app.locals.db) });
  } catch (error) { next(error); }
}

function renderLecturerUpgradeRequests(req, res, next) {
  try {
    const data = portal.listLecturerUpgradeRequests(req.app.locals.db, req.query);
    return res.render('admin/lecturer-upgrade-requests', {
      title: 'Lecturer upgrade requests - StudyHub',
      ...data,
      notice: data.state.success === 'approved' ? 'Request approved. The account now has Lecturer access.'
        : data.state.success === 'rejected' ? 'Request rejected. The Learner role was retained.' : '',
      actionError: data.state.error === 'not_pending' ? 'This request was already processed. The latest status is shown below.'
        : data.state.error === 'account_ineligible' ? 'The account is no longer an active Learner. No decision was applied.' : ''
    });
  } catch (error) {
    if (error instanceof portal.LecturerRequestQueryError) return res.status(400).render('error', {
      title: 'Invalid request filter', statusCode: 400, heading: 'Invalid request filter', message: error.message
    });
    return next(error);
  }
}

function renderLecturerUpgradeRequest(req, res, next) {
  const requestId = parseId(req.params.requestId);
  if (!requestId) return res.sendStatus(404);
  try {
    const request = portal.getLecturerUpgradeRequest(req.app.locals.db, requestId);
    if (!request) return res.sendStatus(404);
    const errorMessages = {
      not_pending: 'This request has already been processed. Its current status is shown below.',
      account_ineligible: 'This account is no longer an active Learner. No decision was applied.',
      reason_required: 'Enter a reason before rejecting this request.',
      invalid_reason: 'The rejection reason must not exceed 1,000 characters.'
    };
    return res.render('admin/lecturer-upgrade-request-detail', {
      title: `Lecturer request ${request.id} - StudyHub`,
      request,
      error: errorMessages[req.query.error] || '',
      saved: ['approved', 'rejected'].includes(req.query.saved) ? req.query.saved : ''
    });
  } catch (error) { return next(error); }
}

function decideLecturerUpgradeRequest(req, res, next) {
  const requestId = parseId(req.params.requestId);
  if (!requestId) return res.sendStatus(404);
  const decision = req.params.decision;
  try {
    const result = portal.decideLecturerUpgradeRequest(
      req.app.locals.db, req.currentUser.id, requestId, decision, req.body.reason
    );
    if (!result.ok) {
      if (result.reason === 'not_found') return res.sendStatus(404);
      return res.redirect(`/admin/lecturer-requests/${requestId}?error=${encodeURIComponent(result.reason)}`);
    }
    return res.redirect(`/admin/lecturer-requests/${requestId}?saved=${result.status}`);
  } catch (error) { return next(error); }
}

module.exports = {
  renderDashboard,
  renderUsers,
  updateUserAccess,
  createLecturerInvitation,
  renderCourses,
  setCoursePublished,
  renderSettings,
  updateSetting,
  renderAuditLogs,
  renderLecturerUpgradeRequests,
  renderLecturerUpgradeRequest,
  decideLecturerUpgradeRequest
};
