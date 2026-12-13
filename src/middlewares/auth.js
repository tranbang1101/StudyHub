const crypto = require('crypto');
const { getCurrentUser } = require('../services/authService');
const { createSessionFamily, isSessionFamilyActive } = require('../services/authSessionService');

function loadCurrentUser(db) {
  return (req, res, next) => {
    res.locals.currentUser = null;
    res.locals.csrfToken = '';

    if (req.session.userId) {
      const user = getCurrentUser(db, req.session.userId);
      if (!user || user.status !== 'active') {
        delete req.session.userId;
        delete req.session.authFamilyId;
      } else if (req.session.authFamilyId && !isSessionFamilyActive(db, req.session.authFamilyId, user.id)) {
        delete req.session.userId;
        delete req.session.authFamilyId;
      } else {
        if (!req.session.authFamilyId) req.session.authFamilyId = createSessionFamily(db, user.id);
        req.currentUser = user;
        res.locals.currentUser = user;
      }
    }

    if (!req.session.csrfToken) {
      req.session.csrfToken = crypto.randomBytes(32).toString('hex');
    }
    res.locals.csrfToken = req.session.csrfToken;
    next();
  };
}

function verifyCsrfToken(req, res, next) {
  const submitted = req.body && req.body._csrf;
  const expected = req.session && req.session.csrfToken;
  if (typeof submitted !== 'string' || typeof expected !== 'string') {
    return res.status(403).render('error', {
      title: '403 — Yêu cầu không hợp lệ',
      statusCode: 403,
      heading: 'Yêu cầu không hợp lệ',
      message: 'Vui lòng tải lại trang và thử lại.'
    });
  }

  const submittedBuffer = Buffer.from(submitted);
  const expectedBuffer = Buffer.from(expected);
  if (submittedBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(submittedBuffer, expectedBuffer)) {
    return res.status(403).render('error', {
      title: '403 — Yêu cầu không hợp lệ',
      statusCode: 403,
      heading: 'Yêu cầu không hợp lệ',
      message: 'Vui lòng tải lại trang và thử lại.'
    });
  }
  return next();
}

function requireAuth(req, res, next) {
  if (!req.currentUser) {
    return res.redirect(getLoginUrl(req));
  }
  return next();
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.currentUser) {
      return res.redirect(getLoginUrl(req));
    }
    if (!allowedRoles.includes(req.currentUser.role_code)) {
      return res.status(403).render('error', {
        title: '403 — Không đủ quyền truy cập',
        statusCode: 403,
        heading: 'Không đủ quyền truy cập',
        message: 'Tài khoản của bạn không có quyền mở trang này.'
      });
    }
    return next();
  };
}

function getLoginUrl(req) {
  const config = req.app?.locals?.config;
  if (!config) return `/login?next=${encodeURIComponent(req.originalUrl || '/')}`;
  const portalHost = new URL(config.portalAppUrl).hostname.toLowerCase();
  if ((req.hostname || '').toLowerCase() === portalHost) {
    const portalTarget = new URL(req.originalUrl || '/portal', config.portalAppUrl).toString();
    return `${config.publicAppUrl}/login?next=${encodeURIComponent(portalTarget)}`;
  }
  return `/login?next=${encodeURIComponent(req.originalUrl || '/')}`;
}

module.exports = { loadCurrentUser, verifyCsrfToken, requireAuth, requireRole };
