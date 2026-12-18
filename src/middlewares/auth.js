const crypto = require('crypto');
const { getCurrentUser } = require('../services/authService');
const authSessions = require('../services/authSessionService');
const accountService = require('../services/authAccountService');

const REMEMBER_COOKIE = 'studyhub.remember';

function readCookie(req, name) {
  const header = req.headers.cookie || '';
  for (const part of header.split(';')) {
    const separator = part.indexOf('=');
    if (separator < 0 || part.slice(0, separator).trim() !== name) continue;
    try {
      return decodeURIComponent(part.slice(separator + 1).trim());
    } catch {
      return null;
    }
  }
  return null;
}

function clearRememberCookie(res, config) {
  res.clearCookie(REMEMBER_COOKIE, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.secureCookies,
    path: '/'
  });
}

function setRememberCookie(res, config, token, expiresAt) {
  res.cookie(REMEMBER_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.secureCookies,
    path: '/',
    expires: new Date(expiresAt)
  });
}

function restoreRememberedSession(db, config) {
  return (req, res, next) => {
    if (req.session.userId) return next();
    const token = readCookie(req, REMEMBER_COOKIE);
    if (!token) return next();
    const remembered = accountService.getRememberedAccount(db, token);
    if (!remembered) {
      clearRememberCookie(res, config);
      return next();
    }

    req.session.regenerate((error) => {
      if (error) return next(error);
      req.session.userId = remembered.userId;
      req.session.authFamilyId = remembered.familyId;
      req.session.csrfToken = crypto.randomBytes(32).toString('hex');
      setRememberCookie(res, config, token, remembered.expiresAt);
      req.session.save((saveError) => (saveError ? next(saveError) : next()));
    });
  };
}

function loadCurrentUser(db) {
  return (req, res, next) => {
    res.locals.currentUser = null;
    res.locals.csrfToken = '';

    if (req.session.userId) {
      const user = getCurrentUser(db, req.session.userId);
      if (!user || user.status !== 'active' || !user.email_verified_at) {
        delete req.session.userId;
        delete req.session.authFamilyId;
      } else if (req.session.authFamilyId && !authSessions.isSessionFamilyActive(db, req.session.authFamilyId, user.id)) {
        delete req.session.userId;
        delete req.session.authFamilyId;
      } else {
        if (!req.session.authFamilyId) req.session.authFamilyId = authSessions.createSessionFamily(db, user.id);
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
  const bodyToken = req.body && req.body._csrf;
  const headerToken = req.get('X-CSRF-Token');
  if (typeof bodyToken === 'string' && typeof headerToken === 'string' && bodyToken !== headerToken) {
    return renderCsrfFailure(res);
  }
  const submitted = typeof headerToken === 'string' ? headerToken : bodyToken;
  const expected = req.session && req.session.csrfToken;
  if (typeof submitted !== 'string' || typeof expected !== 'string') {
    return renderCsrfFailure(res);
  }

  const submittedBuffer = Buffer.from(submitted);
  const expectedBuffer = Buffer.from(expected);
  if (submittedBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(submittedBuffer, expectedBuffer)) {
    return renderCsrfFailure(res);
  }
  return next();
}

function renderCsrfFailure(res) {
  return res.status(403).render('error', {
    title: '403 — Yêu cầu không hợp lệ',
    statusCode: 403,
    heading: 'Yêu cầu không hợp lệ',
    message: 'Vui lòng tải lại trang và thử lại.'
  });
}

function requireAuth(req, res, next) {
  if (!req.currentUser) {
    if (expectsJson(req)) {
      return res.status(401).json({ status: 'error', message: 'Authentication required.' });
    }
    return res.redirect(getLoginUrl(req));
  }
  return next();
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.currentUser) {
      if (expectsJson(req)) {
        return res.status(401).json({ status: 'error', message: 'Authentication required.' });
      }
      return res.redirect(getLoginUrl(req));
    }
    if (!allowedRoles.includes(req.currentUser.role_code)) {
      if (expectsJson(req)) {
        return res.status(403).json({ status: 'error', message: 'Forbidden.' });
      }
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

function expectsJson(req) {
  const path = typeof req.path === 'string' ? req.path : '';
  const contentType = typeof req.is === 'function' && req.is('application/json');
  const accept = typeof req.get === 'function'
    ? req.get('accept')
    : req.headers?.accept;
  const requestedWith = typeof req.get === 'function'
    ? req.get('x-requested-with')
    : req.headers?.['x-requested-with'];
  return path.startsWith('/api/')
    || Boolean(contentType)
    || (typeof accept === 'string' && accept.toLowerCase().includes('application/json'))
    || requestedWith === 'XMLHttpRequest';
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

module.exports = {
  REMEMBER_COOKIE,
  readCookie,
  clearRememberCookie,
  setRememberCookie,
  restoreRememberedSession,
  loadCurrentUser,
  verifyCsrfToken,
  requireAuth,
  requireRole
};
