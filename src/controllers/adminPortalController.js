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
      error: req.query.error || ''
    });
  } catch (error) { next(error); }
}

function updateUserAccess(req, res, next) {
  const targetId = parseId(req.params.userId);
  if (!targetId) return res.sendStatus(404);
  try {
    const result = portal.updateUserAccess(req.app.locals.db, req.currentUser.id, targetId, req.body.roleCode, req.body.status);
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

module.exports = {
  renderDashboard,
  renderUsers,
  updateUserAccess,
  renderCourses,
  setCoursePublished,
  renderSettings,
  updateSetting,
  renderAuditLogs
};
