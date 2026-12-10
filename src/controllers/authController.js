const crypto = require('crypto');
const {
  normalizeEmail,
  validateRegistration,
  createLearnerAccount,
  verifyPassword,
  getUserForAuthentication
} = require('../services/authService');

const DUMMY_PASSWORD_HASH = '$2a$12$cbcJs2ppV5Wmi6j3/cK8cuJOW8J5j79RRWawT8FT2U77EID6hx3FK';

function safeNextPath(value) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return '/profile';
  }
  return value;
}

function regenerateSession(req, userId) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) return reject(error);
      req.session.userId = userId;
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
    next: options.next || '/profile',
    error: options.error || ''
  });
}

function showRegister(req, res) {
  if (req.currentUser) return res.redirect('/profile');
  return renderRegister(res);
}

function asyncRegister(req, res, next) {
  if (req.currentUser) return res.redirect('/profile');

  const { errors, normalizedName, normalizedEmail } = validateRegistration(req.body);
  const values = { fullName: normalizedName, email: normalizedEmail };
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
    return regenerateSession(req, userId)
      .then(() => res.redirect('/profile'))
      .catch(next);
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return renderRegister(res, values, { email: 'Email này đã được sử dụng.' }, 409);
    }
    return next(error);
  }
}

function showLogin(req, res) {
  if (req.currentUser) return res.redirect('/profile');
  return renderLogin(res, {
    next: safeNextPath(req.query.next),
    error: req.query.loggedOut === '1' ? 'Bạn đã đăng xuất.' : ''
  });
}

function asyncLogin(req, res, next) {
  const email = normalizeEmail(req.body.email);
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (email.length > 254 || password.length > 72) {
    return renderLogin(res, {
      email,
      next: safeNextPath(req.body.next),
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
        next: safeNextPath(req.body.next),
        error: 'Email hoặc mật khẩu chưa chính xác.'
      });
    }

    return regenerateSession(req, user.id)
      .then(() => res.redirect(safeNextPath(req.body.next)))
      .catch(next);
  } catch (error) {
    return next(error);
  }
}

function logout(req, res, next) {
  req.session.destroy((error) => {
    if (error) return next(error);
    res.clearCookie('studyhub.sid', {
      httpOnly: true,
      sameSite: 'lax',
      secure: req.app.locals.config.isProduction
    });
    return res.redirect('/login?loggedOut=1');
  });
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
  safeNextPath
};
