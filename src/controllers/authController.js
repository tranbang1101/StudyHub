const crypto = require('crypto');
const {
  normalizeEmail,
  validateRegistration,
  createLearnerAccount,
  verifyPassword,
  getUserForAuthentication
} = require('../services/authService');
const authSessions = require('../services/authSessionService');

const DUMMY_PASSWORD_HASH = '$2a$12$cbcJs2ppV5Wmi6j3/cK8cuJOW8J5j79RRWawT8FT2U77EID6hx3FK';

function safeNextPath(value) {
  if (typeof value !== 'string' || value.length > 2048 || !value.startsWith('/') || value.startsWith('//') || value.includes('\\') || /[\u0000-\u001f\u007f]/.test(value) || /%(?:2f|5c)/i.test(value)) {
    return '/';
  }
  try {
    const target = new URL(value, 'http://localhost');
    if (target.origin !== 'http://localhost') return '/';
    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return '/';
  }
}

function getPostAuthPath(value, roleCode) {
  const nextPath = safeNextPath(value);
  const pathname = new URL(nextPath, 'http://localhost').pathname;
  const restrictedPrefixes = [
    ['/portal', 'learner'],
    ['/lecturer', 'lecturer'],
    ['/admin', 'admin']
  ];
  const restriction = restrictedPrefixes.find(([prefix]) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  if (restriction && restriction[1] !== roleCode) return '/';
  return nextPath;
}

function getPostAuthDestination(value, roleCode, config) {
  if (typeof value !== 'string' || value.length > 2048 || !value) return { surface: 'public', path: '/' };
  if (value.startsWith('/')) return { surface: 'public', path: getPostAuthPath(value, roleCode) };

  try {
    const target = new URL(value);
    const portal = new URL(config.portalAppUrl);
    const path = `${target.pathname}${target.search}${target.hash}`;
    if (target.origin !== portal.origin || target.username || target.password || !authSessions.isAllowedPortalPath(path, roleCode)) {
      return { surface: 'public', path: '/' };
    }
    return { surface: 'portal', path };
  } catch {
    return { surface: 'public', path: '/' };
  }
}

function safeAuthNext(value, config) {
  if (typeof value !== 'string' || value.length > 2048 || !value) return '/';
  if (value.startsWith('/')) return safeNextPath(value);
  try {
    const target = new URL(value);
    const portal = new URL(config.portalAppUrl);
    const portalPath = /^\/(?:portal|lecturer|admin|profile|ai\/workspace)(?:\/|$)/.test(target.pathname);
    if (target.origin !== portal.origin || target.username || target.password || !portalPath) return '/';
    return `${target.origin}${target.pathname}${target.search}${target.hash}`;
  } catch {
    return '/';
  }
}

function safePortalPath(value, roleCode, config) {
  if (typeof value !== 'string' || value.length > 2048 || !value) return null;
  try {
    const portalUrl = new URL(value, config.portalAppUrl);
    if (!value.startsWith('/') && portalUrl.origin !== new URL(config.portalAppUrl).origin) return null;
    const path = `${portalUrl.pathname}${portalUrl.search}${portalUrl.hash}`;
    return authSessions.isAllowedPortalPath(path, roleCode) ? path : null;
  } catch {
    return null;
  }
}

function regenerateSession(req, userId, familyId) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) return reject(error);
      req.session.userId = userId;
      req.session.authFamilyId = familyId;
      req.session.csrfToken = crypto.randomBytes(32).toString('hex');
      req.session.save((saveError) => (saveError ? reject(saveError) : resolve()));
    });
  });
}

function renderRegister(res, values = {}, errors = {}, status = 200) {
  return res.status(status).render('auth/register', {
    title: 'Tạo tài khoản — StudyHub',
    values,
    errors
  });
}

function renderLogin(res, options = {}) {
  return res.status(options.status || 200).render('auth/login', {
    title: 'Đăng nhập — StudyHub',
    email: options.email || '',
    next: options.next || '/',
    error: options.error || ''
  });
}

function showRegister(req, res) {
  if (req.currentUser) return redirectAfterAuth(req, res, req.query.next, req.currentUser.role_code);
  return renderRegister(res, { next: safeAuthNext(req.query.next, req.app.locals.config) });
}

function asyncRegister(req, res, next) {
  if (req.currentUser) return redirectAfterAuth(req, res, req.body.next, req.currentUser.role_code);

  const { errors, normalizedName, normalizedEmail } = validateRegistration(req.body);
  const values = { fullName: normalizedName, email: normalizedEmail, next: safeAuthNext(req.body.next, req.app.locals.config) };
  if (Object.keys(errors).length) return renderRegister(res, values, errors, 422);

  try {
    const db = req.app.locals.db;
    if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(normalizedEmail)) {
      return renderRegister(res, values, { email: 'Email này đã được sử dụng.' }, 409);
    }

    const userId = createLearnerAccount(db, {
      fullName: normalizedName,
      email: normalizedEmail,
      password: req.body.password
    });
    const familyId = authSessions.createSessionFamily(db, userId);
    return regenerateSession(req, userId, familyId)
      .then(() => redirectAfterAuth(req, res, req.body.next, 'learner'))
      .catch(next);
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return renderRegister(res, values, { email: 'Email này đã được sử dụng.' }, 409);
    }
    return next(error);
  }
}

function showLogin(req, res) {
  if (req.currentUser) return redirectAfterAuth(req, res, req.query.next, req.currentUser.role_code);
  return renderLogin(res, {
    next: safeAuthNext(req.query.next, req.app.locals.config),
    error: req.query.loggedOut === '1' ? 'Bạn đã đăng xuất.' : ''
  });
}

function asyncLogin(req, res, next) {
  const email = normalizeEmail(req.body.email);
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (email.length > 254 || password.length > 72) {
    return renderLogin(res, {
      email,
      next: safeAuthNext(req.body.next, req.app.locals.config),
      error: 'Email hoặc mật khẩu chưa chính xác.'
    });
  }

  try {
    const db = req.app.locals.db;
    const user = getUserForAuthentication(db, email);
    const validPassword = verifyPassword(password, user ? user.password_hash : DUMMY_PASSWORD_HASH);
    if (!user || !validPassword || user.status !== 'active') {
      return renderLogin(res, {
        email,
        next: safeAuthNext(req.body.next, req.app.locals.config),
        error: 'Email hoặc mật khẩu chưa chính xác.'
      });
    }

    const familyId = authSessions.createSessionFamily(db, user.id);
    return regenerateSession(req, user.id, familyId)
      .then(() => redirectAfterAuth(req, res, req.body.next, user.role_code))
      .catch(next);
  } catch (error) {
    return next(error);
  }
}

function logout(req, res, next) {
  authSessions.revokeSessionFamily(req.app.locals.db, req.session.authFamilyId, req.session.userId);
  req.session.destroy((error) => {
    if (error) return next(error);
    res.clearCookie('studyhub.sid', {
      httpOnly: true,
      sameSite: 'lax',
      secure: req.app.locals.config.secureCookies
    });
    const config = req.app.locals.config;
    const isPortalHost = (req.hostname || '').toLowerCase() === new URL(config.portalAppUrl).hostname.toLowerCase();
    return res.redirect(isPortalHost ? `${config.publicAppUrl}/login?loggedOut=1` : '/login?loggedOut=1');
  });
}

function openPortal(req, res) {
  const targetPath = safePortalPath(req.query.next, req.currentUser.role_code, req.app.locals.config);
  if (!targetPath) return res.redirect(getPostAuthPath('', req.currentUser.role_code));
  return issuePortalHandoff(req, res, targetPath);
}

function consumePortalHandoff(req, res, next) {
  const config = req.app.locals.config;
  const expectedOrigin = new URL(config.publicAppUrl).origin;
  if (req.get('origin') !== expectedOrigin) {
    return res.status(403).render('error', {
      title: '403 — Xác thực không hợp lệ', statusCode: 403,
      heading: 'Không thể chuyển phiên đăng nhập', message: 'Vui lòng quay lại Website và thử mở Portal lại.'
    });
  }

  const result = authSessions.consumeHandoffToken(req.app.locals.db, req.body.handoffToken);
  if (!result) return res.status(403).render('error', {
    title: '403 — Liên kết đăng nhập đã hết hạn', statusCode: 403,
    heading: 'Liên kết đăng nhập đã hết hạn', message: 'Vui lòng quay lại Website và mở Portal lại.'
  });

  return regenerateSession(req, result.userId, result.familyId)
    .then(() => res.redirect(303, result.targetPath))
    .catch(next);
}

function issuePortalHandoff(req, res, targetPath) {
  const config = req.app.locals.config;
  const token = authSessions.createHandoffToken(req.app.locals.db, {
    userId: req.session.userId,
    familyId: req.session.authFamilyId,
    targetPath
  });
  res.set('Referrer-Policy', 'no-referrer');
  return res.render('auth/handoff', {
    title: 'Đang mở StudyHub Portal',
    consumeUrl: `${config.portalAppUrl}/auth/consume`,
    token,
    targetLabel: targetPath
  });
}

function redirectAfterAuth(req, res, value, roleCode) {
  const destination = getPostAuthDestination(value, roleCode, req.app.locals.config);
  if (destination.surface === 'portal') return issuePortalHandoff(req, res, destination.path);
  return res.redirect(destination.path);
}

function showProfile(req, res) {
  return res.render('auth/profile', {
    title: 'Hồ sơ của tôi — StudyHub',
    user: req.currentUser,
    errors: {},
    saved: req.query.saved === '1'
  });
}

function updateProfile(req, res, next) {
  const fullName = String(req.body.fullName || '').trim().replace(/\s+/g, ' ');
  const bio = String(req.body.bio || '').trim();
  const errors = {};
  if (fullName.length < 2 || fullName.length > 100) errors.fullName = 'Họ tên cần có từ 2 đến 100 ký tự.';
  if (bio.length > 500) errors.bio = 'Giới thiệu không được vượt quá 500 ký tự.';

  if (Object.keys(errors).length) {
    return res.status(422).render('auth/profile', {
      title: 'Hồ sơ của tôi — StudyHub',
      user: { ...req.currentUser, full_name: fullName, bio },
      errors,
      saved: false
    });
  }

  try {
    const db = req.app.locals.db;
    const update = db.transaction(() => {
      db.prepare('UPDATE users SET full_name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
        .run(fullName, req.currentUser.id);
      db.prepare(`
        INSERT INTO user_profiles (user_id, bio) VALUES (?, ?)
        ON CONFLICT(user_id) DO UPDATE SET bio = excluded.bio, updated_at = CURRENT_TIMESTAMP
      `).run(req.currentUser.id, bio || null);
    });
    update();
    return res.redirect('/profile?saved=1');
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  showRegister,
  asyncRegister,
  showLogin,
  asyncLogin,
  logout,
  showProfile,
  updateProfile,
  safeNextPath,
  getPostAuthPath,
  getPostAuthDestination,
  safeAuthNext,
  openPortal,
  consumePortalHandoff
};
