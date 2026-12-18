const crypto = require('crypto');
const {
  normalizeEmail,
  validateRegistration,
  validatePassword,
  createLearnerAccount,
  verifyPassword,
  getUserForAuthentication
} = require('../services/authService');
const authSessions = require('../services/authSessionService');
const adminPortal = require('../services/adminPortalService');
const accountService = require('../services/authAccountService');
const {
  REMEMBER_COOKIE,
  readCookie,
  clearRememberCookie,
  setRememberCookie
} = require('../middlewares/auth');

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

function renderRegister(res, values = {}, errors = {}, status = 200, notice = '') {
  const config = res.app.locals.config;
  return res.status(status).render('auth/register', {
    title: 'Tạo tài khoản — StudyHub',
    values,
    errors,
    notice,
    registrationEnabled: config.accountRegistrationEnabled,
    termsVersion: config.termsOfServiceVersion,
    privacyVersion: config.privacyPolicyVersion
  });
}

function renderLogin(res, options = {}) {
  return res.status(options.status || 200).render('auth/login', {
    title: 'Đăng nhập — StudyHub',
    email: options.email || '',
    next: options.next || '/',
    error: options.error || '',
    googleOAuthEnabled: res.app.locals.config.googleOAuthEnabled
  });
}

function showRegister(req, res) {
  if (req.currentUser) return redirectAfterAuth(req, res, req.query.next, req.currentUser.role_code);
  const notice = req.query.reason === 'registration-paused'
    ? 'Đăng ký đang tạm hoãn cho đến khi Điều khoản dịch vụ và Chính sách quyền riêng tư được công bố.'
    : req.query.reason === 'google-signup'
      ? 'Tài khoản Google chưa có trên StudyHub. Đăng ký tài khoản mới hiện đang tạm hoãn.'
      : '';
  return renderRegister(res, { next: safeAuthNext(req.query.next, req.app.locals.config) }, {}, 200, notice);
}

function showLecturerInvitation(req, res, next) {
  try {
    if (!req.app.locals.config.accountRegistrationEnabled) {
      return res.status(503).render('auth/registration-paused', {
        title: 'Đăng ký đang tạm hoãn — StudyHub',
        message: 'StudyHub đang tạm hoãn tạo tài khoản mới cho đến khi Điều khoản dịch vụ và Chính sách quyền riêng tư được công bố.'
      });
    }
    if (req.currentUser) return res.status(409).render('error', { title: 'Lời mời giảng viên — StudyHub', statusCode: 409, heading: 'Hãy đăng xuất trước', message: 'Đăng xuất tài khoản hiện tại rồi mở lại liên kết mời để tạo tài khoản giảng viên.' });
    const invitation = adminPortal.getLecturerInvitation(req.app.locals.db, req.params.token);
    if (!invitation) return res.status(410).render('error', { title: 'Lời mời không còn hiệu lực — StudyHub', statusCode: 410, heading: 'Lời mời không còn hiệu lực', message: 'Liên kết có thể đã hết hạn, đã được sử dụng hoặc không hợp lệ. Hãy liên hệ quản trị viên để nhận lời mời mới.' });
    return res.render('auth/lecturer-invitation', { title: 'Nhận lời mời giảng viên — StudyHub', invitation, token: req.params.token, error: '' });
  } catch (error) { return next(error); }
}

function acceptLecturerInvitation(req, res, next) {
  if (!req.app.locals.config.accountRegistrationEnabled) {
    return res.status(503).render('auth/registration-paused', {
      title: 'Đăng ký đang tạm hoãn — StudyHub',
      message: 'StudyHub đang tạm hoãn tạo tài khoản mới cho đến khi Điều khoản dịch vụ và Chính sách quyền riêng tư được công bố.'
    });
  }
  const db = req.app.locals.db;
  const invitation = adminPortal.getLecturerInvitation(db, req.params.token);
  if (!invitation) return res.status(410).render('error', { title: 'Lời mời không còn hiệu lực — StudyHub', statusCode: 410, heading: 'Lời mời không còn hiệu lực', message: 'Liên kết có thể đã hết hạn, đã được sử dụng hoặc không hợp lệ.' });
  if (req.currentUser) return res.status(409).render('error', { title: 'Lời mời giảng viên — StudyHub', statusCode: 409, heading: 'Hãy đăng xuất trước', message: 'Đăng xuất tài khoản hiện tại rồi mở lại liên kết mời.' });
  if (typeof req.body.password !== 'string' || req.body.password !== req.body.confirmPassword) {
    return res.status(422).render('auth/lecturer-invitation', { title: 'Nhận lời mời giảng viên — StudyHub', invitation, token: req.params.token, error: 'Mật khẩu xác nhận chưa khớp.' });
  }
  try {
    const result = adminPortal.acceptLecturerInvitation(db, req.params.token, req.body.password);
    if (!result.ok) return res.status(422).render('auth/lecturer-invitation', { title: 'Nhận lời mời giảng viên — StudyHub', invitation, token: req.params.token, error: result.reason === 'invalid_password' ? 'Mật khẩu cần có 12–72 ký tự.' : 'Lời mời không còn hiệu lực hoặc email đã được đăng ký.' });
    const familyId = authSessions.createSessionFamily(db, result.userId);
    const lecturerPortal = new URL('/lecturer', req.app.locals.config.portalAppUrl).toString();
    return regenerateSession(req, result.userId, familyId).then(() => redirectAfterAuth(req, res, lecturerPortal, 'lecturer')).catch(next);
  } catch (error) { return next(error); }
}

function asyncRegister(req, res, next) {
  if (req.currentUser) return redirectAfterAuth(req, res, req.body.next, req.currentUser.role_code);

  const { errors, normalizedName, normalizedEmail } = validateRegistration(req.body);
  const values = {
    fullName: normalizedName,
    email: normalizedEmail,
    next: safeAuthNext(req.body.next, req.app.locals.config),
    termsAccepted: req.body.termsAccepted === 'on'
  };
  if (Object.keys(errors).length) return renderRegister(res, values, errors, 422);
  const config = req.app.locals.config;
  if (!config.accountRegistrationEnabled) {
    return renderRegister(
      res,
      values,
      {},
      503,
      'Đăng ký đang tạm hoãn cho đến khi StudyHub công bố Điều khoản dịch vụ và Chính sách quyền riêng tư.'
    );
  }
  if (req.body.termsAccepted !== 'on') {
    return renderRegister(res, values, { termsAccepted: 'Vui lòng xác nhận đã đọc và đồng ý với Điều khoản dịch vụ và Chính sách quyền riêng tư.' }, 422);
  }

  try {
    const db = req.app.locals.db;
    if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(normalizedEmail)) {
      return renderRegister(res, values, { email: 'Email này đã được sử dụng.' }, 409);
    }

    const userId = createLearnerAccount(db, {
      fullName: normalizedName,
      email: normalizedEmail,
      password: req.body.password,
      emailVerified: false,
      legalAcceptance: {
        termsVersion: config.termsOfServiceVersion,
        privacyVersion: config.privacyPolicyVersion
      }
    });
    const token = accountService.createEmailToken(db, userId, 'verify_email');
    const verificationUrl = new URL('/verify-email/confirm', config.publicAppUrl);
    verificationUrl.searchParams.set('token', token);
    verificationUrl.searchParams.set('next', values.next);
    return req.app.locals.authEmailService.sendVerification({
      email: normalizedEmail,
      fullName: normalizedName,
      language: readCookie(req, 'studyhub-language'),
      url: verificationUrl.toString()
    }).then(() => res.status(202).render('auth/verification-pending', {
      title: 'Xác minh email — StudyHub',
      email: normalizedEmail,
      deliveryError: false,
      submitted: false
    })).catch((error) => {
      logEmailDeliveryFailure(error);
      return res.status(202).render('auth/verification-pending', {
        title: 'Xác minh email — StudyHub',
        email: normalizedEmail,
        deliveryError: true,
        submitted: false
      });
    });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return renderRegister(res, values, { email: 'Email này đã được sử dụng.' }, 409);
    }
    return next(error);
  }
}

function showLogin(req, res) {
  if (req.currentUser) return redirectAfterAuth(req, res, req.query.next, req.currentUser.role_code);
  const queryError = req.query.loggedOut === '1' ? 'Bạn đã đăng xuất.'
    : req.query.verified === '1' ? 'Email đã được xác minh. Bạn có thể đăng nhập.'
      : req.query.passwordReset === '1' ? 'Mật khẩu đã được đặt lại. Hãy đăng nhập bằng mật khẩu mới.'
        : req.query.google === 'unavailable' ? 'Đăng nhập Google chưa được cấu hình.'
          : req.query.google === 'cancelled' ? 'Bạn đã hủy đăng nhập Google.'
            : req.query.google === 'registration-paused' ? 'Tài khoản Google chưa có trên StudyHub và đăng ký tài khoản mới đang tạm hoãn.'
            : req.query.google === 'failed' ? 'Không thể xác minh tài khoản Google. Hãy thử lại hoặc đăng nhập bằng email.'
              : '';
  return renderLogin(res, {
    next: safeAuthNext(req.query.next, req.app.locals.config),
    error: queryError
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
    if (!user || !validPassword) {
      return renderLogin(res, {
        email,
        next: safeAuthNext(req.body.next, req.app.locals.config),
        error: 'Email hoặc mật khẩu chưa chính xác.'
      });
    }
    if (user.status !== 'active') {
      return renderLogin(res, {
        email,
        next: safeAuthNext(req.body.next, req.app.locals.config),
        error: user.status === 'suspended' ? 'Tài khoản đang bị tạm khóa. Vui lòng liên hệ quản trị viên để biết thêm thông tin.' : 'Tài khoản hiện đã bị vô hiệu hóa. Vui lòng liên hệ quản trị viên.'
      });
    }
    if (!user.email_verified_at) {
      return renderLogin(res, {
        email,
        next: safeAuthNext(req.body.next, req.app.locals.config),
        error: 'Email của bạn chưa được xác minh. Hãy mở trang gửi lại email xác minh.'
      });
    }

    const familyId = authSessions.createSessionFamily(db, user.id);
    const rememberMe = req.body.rememberMe === 'on';
    const oldRememberToken = readCookie(req, REMEMBER_COOKIE);
    if (oldRememberToken) accountService.revokeRememberToken(db, oldRememberToken);
    clearRememberCookie(res, req.app.locals.config);
    return regenerateSession(req, user.id, familyId)
      .then(() => {
        if (rememberMe) {
          const rememberToken = accountService.createRememberToken(db, user.id, familyId);
          setRememberCookie(res, req.app.locals.config, rememberToken.token, rememberToken.expiresAt);
        }
        return redirectAfterAuth(req, res, req.body.next, user.role_code);
      })
      .catch(next);
  } catch (error) {
    return next(error);
  }
}

function logout(req, res, next) {
  authSessions.revokeSessionFamily(req.app.locals.db, req.session.authFamilyId, req.session.userId);
  accountService.revokeRememberTokensForFamily(req.app.locals.db, req.session.authFamilyId);
  accountService.revokeRememberToken(req.app.locals.db, readCookie(req, REMEMBER_COOKIE));
  req.session.destroy((error) => {
    if (error) return next(error);
    res.clearCookie('studyhub.sid', {
      httpOnly: true,
      sameSite: 'lax',
      secure: req.app.locals.config.secureCookies
    });
    clearRememberCookie(res, req.app.locals.config);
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
  const expectedAudience = new URL(config.portalAppUrl).origin;
  const portalHostname = new URL(config.portalAppUrl).hostname.toLowerCase();
  let requestOrigin = '';
  try {
    requestOrigin = new URL(`${req.protocol}://${req.get('host')}`).origin;
  } catch {
    requestOrigin = '';
  }
  if ((req.hostname || '').toLowerCase() !== portalHostname
    || requestOrigin !== expectedAudience
    || req.get('origin') !== expectedOrigin) {
    return res.status(403).render('error', {
      title: '403 — Xác thực không hợp lệ', statusCode: 403,
      heading: 'Không thể chuyển phiên đăng nhập', message: 'Vui lòng quay lại Website và thử mở Portal lại.'
    });
  }

  const result = authSessions.consumeHandoffToken(req.app.locals.db, req.body.handoffToken, {
    audience: expectedAudience,
    clientId: authSessions.PORTAL_CLIENT_ID
  });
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
    targetPath,
    audience: new URL(config.portalAppUrl).origin,
    clientId: authSessions.PORTAL_CLIENT_ID
  });
  res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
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

function showForgotPassword(req, res) {
  return res.render('auth/forgot-password', {
    title: 'Quên mật khẩu — StudyHub',
    email: '',
    submitted: false,
    message: ''
  });
}

async function requestPasswordReset(req, res, next) {
  try {
    const email = normalizeEmail(req.body.email);
    const config = req.app.locals.config;
    const genericMessage = 'Nếu địa chỉ này có tài khoản, hướng dẫn đặt lại mật khẩu sẽ được gửi.';
    if (email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      const user = accountService.findUserByEmail(req.app.locals.db, email);
      if (user && user.status === 'active') {
        const token = accountService.createEmailToken(req.app.locals.db, user.id, 'password_reset');
        const resetUrl = new URL('/reset-password', config.publicAppUrl);
        resetUrl.searchParams.set('token', token);
        try {
          await req.app.locals.authEmailService.sendPasswordReset({
            email: user.email,
            fullName: user.full_name,
            language: readCookie(req, 'studyhub-language'),
            url: resetUrl.toString()
          });
        } catch (error) {
          logEmailDeliveryFailure(error);
        }
      }
    }
    return res.render('auth/forgot-password', {
      title: 'Quên mật khẩu — StudyHub',
      email,
      submitted: true,
      message: genericMessage
    });
  } catch (error) {
    return next(error);
  }
}

function showResetPassword(req, res) {
  const token = typeof req.query.token === 'string' ? req.query.token : '';
  const record = accountService.findEmailToken(req.app.locals.db, token, 'password_reset');
  res.set('Referrer-Policy', 'no-referrer');
  return res.status(record ? 200 : 410).render('auth/reset-password', {
    title: 'Đặt lại mật khẩu — StudyHub',
    token: record ? token : '',
    errors: {},
    invalidToken: !record
  });
}

function updateResetPassword(req, res) {
  const token = typeof req.body.token === 'string' ? req.body.token : '';
  const record = accountService.findEmailToken(req.app.locals.db, token, 'password_reset');
  if (!record) {
    res.set('Referrer-Policy', 'no-referrer');
    return res.status(410).render('auth/reset-password', {
      title: 'Đặt lại mật khẩu — StudyHub',
      token: '',
      errors: {},
      invalidToken: true
    });
  }
  const errors = validatePassword(req.body.password, req.body.confirmPassword);
  if (Object.keys(errors).length) {
    res.set('Referrer-Policy', 'no-referrer');
    return res.status(422).render('auth/reset-password', {
      title: 'Đặt lại mật khẩu — StudyHub',
      token,
      errors,
      invalidToken: false
    });
  }
  const userId = accountService.resetPassword(req.app.locals.db, token, req.body.password);
  if (!userId) {
    res.set('Referrer-Policy', 'no-referrer');
    return res.status(410).render('auth/reset-password', {
      title: 'Đặt lại mật khẩu — StudyHub',
      token: '',
      errors: {},
      invalidToken: true
    });
  }
  return res.redirect('/login?passwordReset=1');
}

function showVerificationPending(req, res) {
  return res.render('auth/verification-pending', {
    title: 'Xác minh email — StudyHub',
    email: typeof req.query.email === 'string' ? normalizeEmail(req.query.email) : '',
    deliveryError: false,
    submitted: false
  });
}

function resendVerificationEmail(req, res) {
  const email = normalizeEmail(req.body.email);
  const user = email.length <= 254 ? accountService.findUserByEmail(req.app.locals.db, email) : null;
  const send = user && user.status === 'active' && !user.email_verified_at
    ? (async () => {
      const token = accountService.createEmailToken(req.app.locals.db, user.id, 'verify_email');
      const verificationUrl = new URL('/verify-email/confirm', req.app.locals.config.publicAppUrl);
      verificationUrl.searchParams.set('token', token);
      await req.app.locals.authEmailService.sendVerification({
        email: user.email,
        fullName: user.full_name,
        language: readCookie(req, 'studyhub-language'),
        url: verificationUrl.toString()
      });
    })()
    : Promise.resolve();
  return send.catch(logEmailDeliveryFailure).then(() => res.render('auth/verification-pending', {
    title: 'Xác minh email — StudyHub',
    email,
    deliveryError: false,
    submitted: true
  }));
}

function showEmailVerification(req, res) {
  const token = typeof req.query.token === 'string' ? req.query.token : '';
  const record = accountService.findEmailToken(req.app.locals.db, token, 'verify_email');
  res.set('Referrer-Policy', 'no-referrer');
  return res.status(record ? 200 : 410).render('auth/verify-email', {
    title: 'Xác minh email — StudyHub',
    token: record ? token : '',
    invalidToken: !record
  });
}

function confirmEmailVerification(req, res) {
  const userId = accountService.verifyEmailToken(req.app.locals.db, req.body.token);
  if (!userId) {
    res.set('Referrer-Policy', 'no-referrer');
    return res.status(410).render('auth/verify-email', {
      title: 'Xác minh email — StudyHub',
      token: '',
      invalidToken: true
    });
  }
  return res.redirect('/login?verified=1');
}

function showGoogleSignupCompletion(req, res) {
  const config = req.app.locals.config;
  if (!config.accountRegistrationEnabled) {
    return res.status(503).render('auth/registration-paused', {
      title: 'Đăng ký đang tạm hoãn — StudyHub',
      message: 'StudyHub đang tạm hoãn tạo tài khoản mới cho đến khi Điều khoản dịch vụ và Chính sách quyền riêng tư được công bố.'
    });
  }
  const token = readCookie(req, 'studyhub.oauth-pending');
  if (!accountService.findGooglePending(req.app.locals.db, token)) return res.redirect('/login?google=failed');
  return res.render('auth/google-signup-consent', {
    title: 'Hoàn tất tài khoản Google — StudyHub',
    error: ''
  });
}

function completeGoogleSignup(req, res, next) {
  const config = req.app.locals.config;
  if (!config.accountRegistrationEnabled) {
    return res.status(503).render('auth/registration-paused', {
      title: 'Đăng ký đang tạm hoãn — StudyHub',
      message: 'StudyHub đang tạm hoãn tạo tài khoản mới cho đến khi Điều khoản dịch vụ và Chính sách quyền riêng tư được công bố.'
    });
  }
  if (req.body.termsAccepted !== 'on') {
    return res.status(422).render('auth/google-signup-consent', {
      title: 'Hoàn tất tài khoản Google — StudyHub',
      error: 'Vui lòng xác nhận đã đọc và đồng ý với Điều khoản dịch vụ và Chính sách quyền riêng tư.'
    });
  }
  const token = readCookie(req, 'studyhub.oauth-pending');
  const result = accountService.completeGoogleSignup(req.app.locals.db, token, {
    termsVersion: config.termsOfServiceVersion,
    privacyVersion: config.privacyPolicyVersion
  });
  res.clearCookie('studyhub.oauth-pending', {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.secureCookies,
    path: '/auth/google/complete'
  });
  if (!result) return res.redirect('/login?google=failed');
  try {
    const familyId = authSessions.createSessionFamily(req.app.locals.db, result.userId);
    return regenerateSession(req, result.userId, familyId)
      .then(() => redirectAfterAuth(req, res, req.body.next, result.roleCode))
      .catch(next);
  } catch (error) {
    return next(error);
  }
}

function startGoogleOAuth(req, res) {
  const config = req.app.locals.config;
  if (!config.googleOAuthEnabled) return res.redirect('/login?google=unavailable');
  const state = accountService.createGoogleState(req.app.locals.db);
  res.cookie('studyhub.oauth-state', state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.secureCookies,
    path: '/auth/google/callback',
    maxAge: accountService.GOOGLE_STATE_TTL_MS
  });
  const authorizationUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authorizationUrl.search = new URLSearchParams({
    client_id: config.googleClientId,
    redirect_uri: config.googleCallbackUrl,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account'
  }).toString();
  return res.redirect(authorizationUrl.toString());
}

async function completeGoogleOAuth(req, res, next) {
  const config = req.app.locals.config;
  const state = typeof req.query.state === 'string' ? req.query.state : '';
  const cookieState = readCookie(req, 'studyhub.oauth-state');
  const statesMatch = typeof cookieState === 'string'
    && cookieState.length === state.length
    && crypto.timingSafeEqual(Buffer.from(cookieState), Buffer.from(state));
  res.clearCookie('studyhub.oauth-state', {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.secureCookies,
    path: '/auth/google/callback'
  });
  if (!statesMatch || !accountService.consumeGoogleState(req.app.locals.db, state)) {
    return res.redirect('/login?google=failed');
  }
  if (req.query.error === 'access_denied') return res.redirect('/login?google=cancelled');
  const code = typeof req.query.code === 'string' ? req.query.code : '';
  if (!config.googleOAuthEnabled || !code || code.length > 4096) return res.redirect('/login?google=failed');

  try {
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: config.googleClientId,
        client_secret: config.googleClientSecret,
        redirect_uri: config.googleCallbackUrl,
        grant_type: 'authorization_code'
      }),
      signal: AbortSignal.timeout(10000)
    });
    if (!tokenResponse.ok) return res.redirect('/login?google=failed');
    const tokenBody = await tokenResponse.json();
    if (typeof tokenBody.access_token !== 'string' || !tokenBody.access_token) return res.redirect('/login?google=failed');

    const profileResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { authorization: `Bearer ${tokenBody.access_token}` },
      signal: AbortSignal.timeout(10000)
    });
    if (!profileResponse.ok) return res.redirect('/login?google=failed');
    const profile = await profileResponse.json();
    const email = normalizeEmail(profile.email);
    if (profile.email_verified !== true || typeof profile.sub !== 'string' || !profile.sub
      || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.redirect('/login?google=failed');
    }

    const db = req.app.locals.db;
    let user = accountService.getGoogleAccount(db, profile.sub);
    if (!user) {
      user = accountService.findUserByEmail(db, email);
      if (!user) {
        if (!config.accountRegistrationEnabled) return res.redirect('/login?google=registration-paused');
        const pendingToken = accountService.createGooglePending(db, {
          subject: profile.sub,
          email,
          fullName: profile.name
        });
        res.cookie('studyhub.oauth-pending', pendingToken, {
          httpOnly: true,
          sameSite: 'lax',
          secure: config.secureCookies,
          path: '/auth/google/complete',
          maxAge: accountService.GOOGLE_STATE_TTL_MS
        });
        return res.redirect('/auth/google/complete');
      }
      if (user.status !== 'active') return res.redirect('/login?google=failed');
      if (!user.email_verified_at) {
        db.prepare('UPDATE users SET email_verified_at = CURRENT_TIMESTAMP WHERE id = ?').run(user.id);
      }
      if (!accountService.linkGoogleAccount(db, user.id, profile.sub, email)) {
        const linkedUser = accountService.getGoogleAccount(db, profile.sub);
        if (!linkedUser || linkedUser.id !== user.id) return res.redirect('/login?google=failed');
      }
    } else if (user.status !== 'active') {
      return res.redirect('/login?google=failed');
    }

    const familyId = authSessions.createSessionFamily(db, user.id);
    return regenerateSession(req, user.id, familyId)
      .then(() => redirectAfterAuth(req, res, req.query.next, user.role_code))
      .catch(next);
  } catch (error) {
    logGoogleOAuthFailure(error);
    return res.redirect('/login?google=failed');
  }
}

function logEmailDeliveryFailure(error) {
  const code = typeof error?.code === 'string' ? error.code : 'SMTP_DELIVERY_FAILED';
  console.error('[StudyHub] Authentication email delivery failed.', { code });
}

function logGoogleOAuthFailure(error) {
  const code = typeof error?.code === 'string' ? error.code : 'GOOGLE_OAUTH_FAILED';
  console.error('[StudyHub] Google OAuth request failed.', { code });
}

function createTestUser(req, res, next) {
  if (!req.app.locals.config.isTest) return res.sendStatus(404);
  const { errors, normalizedName, normalizedEmail } = validateRegistration(req.body || {});
  if (Object.keys(errors).length) return res.status(422).json({ errors });
  try {
    const userId = createLearnerAccount(req.app.locals.db, {
      fullName: normalizedName,
      email: normalizedEmail,
      password: req.body.password,
      emailVerified: req.body.emailVerified === true
    });
    return res.status(201).json({ created: true, userId });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') return res.status(409).json({ created: false });
    return next(error);
  }
}

module.exports = {
  showRegister,
  showLecturerInvitation,
  acceptLecturerInvitation,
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
  consumePortalHandoff,
  showForgotPassword,
  requestPasswordReset,
  showResetPassword,
  updateResetPassword,
  showVerificationPending,
  resendVerificationEmail,
  showEmailVerification,
  confirmEmailVerification,
  startGoogleOAuth,
  completeGoogleOAuth,
  showGoogleSignupCompletion,
  completeGoogleSignup,
  createTestUser
};
