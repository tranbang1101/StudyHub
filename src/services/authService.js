const bcrypt = require('bcryptjs');

const PASSWORD_COST = 12;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function validatePassword(password, confirmPassword) {
  const errors = {};
  if (typeof password !== 'string' || password.length < 12 || password.length > 72 || Buffer.byteLength(password, 'utf8') > 72) {
    errors.password = 'Mật khẩu cần có từ 12 đến 72 ký tự.';
  }
  if (password !== confirmPassword) {
    errors.confirmPassword = 'Mật khẩu xác nhận chưa khớp.';
  }
  return errors;
}

function validateRegistration({ fullName, email, password, confirmPassword }) {
  const errors = {};
  const normalizedName = String(fullName || '').trim().replace(/\s+/g, ' ');
  const normalizedEmail = normalizeEmail(email);

  if (normalizedName.length < 2 || normalizedName.length > 100) {
    errors.fullName = 'Họ tên cần có từ 2 đến 100 ký tự.';
  }
  if (normalizedEmail.length > 254 || !EMAIL_PATTERN.test(normalizedEmail)) {
    errors.email = 'Vui lòng nhập địa chỉ email hợp lệ.';
  }
  Object.assign(errors, validatePassword(password, confirmPassword));

  return { errors, normalizedName, normalizedEmail };
}

function createLearnerAccount(db, { fullName, email, password, emailVerified = false, legalAcceptance = null }) {
  const passwordHash = bcrypt.hashSync(password, PASSWORD_COST);
  const emailVerifiedAt = emailVerified ? new Date().toISOString() : null;
  const createAccount = db.transaction(() => {
    const learner = db.prepare('SELECT id FROM roles WHERE code = ?').get('learner');
    const freeTier = db.prepare('SELECT id FROM subscription_tiers WHERE code = ? AND is_active = 1').get('free');
    if (!learner || !freeTier) {
      throw new Error('Thiếu cấu hình vai trò Learner hoặc gói Free.');
    }

    const result = db.prepare(`
      INSERT INTO users (email, password_hash, full_name, role_id, subscription_tier_id, email_verified_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(email, passwordHash, fullName, learner.id, freeTier.id, emailVerifiedAt);

    db.prepare('INSERT INTO user_profiles (user_id) VALUES (?)').run(result.lastInsertRowid);
    if (legalAcceptance) {
      db.prepare(`
        INSERT INTO user_legal_acceptances(user_id, terms_version, privacy_version)
        VALUES (?, ?, ?)
      `).run(result.lastInsertRowid, legalAcceptance.termsVersion, legalAcceptance.privacyVersion);
    }
    return Number(result.lastInsertRowid);
  });

  return createAccount();
}

function verifyPassword(password, passwordHash) {
  return bcrypt.compareSync(password, passwordHash);
}

function getUserForAuthentication(db, email) {
  return db.prepare(`
    SELECT u.id, u.email, u.password_hash, u.full_name, u.status, u.email_verified_at,
      r.code AS role_code, r.name AS role_name,
      st.code AS tier_code, st.name AS tier_name
    FROM users u
    JOIN roles r ON r.id = u.role_id
    JOIN subscription_tiers st ON st.id = u.subscription_tier_id
    WHERE u.email = ?
  `).get(normalizeEmail(email));
}

function getCurrentUser(db, userId) {
  return db.prepare(`
    SELECT u.id, u.email, u.full_name, u.status, u.created_at, u.email_verified_at,
      r.code AS role_code, r.name AS role_name,
      st.code AS tier_code, st.name AS tier_name,
      up.bio, up.avatar_url, up.language
    FROM users u
    JOIN roles r ON r.id = u.role_id
    JOIN subscription_tiers st ON st.id = u.subscription_tier_id
    LEFT JOIN user_profiles up ON up.user_id = u.id
    WHERE u.id = ?
  `).get(userId);
}

module.exports = {
  normalizeEmail,
  validatePassword,
  validateRegistration,
  createLearnerAccount,
  verifyPassword,
  getUserForAuthentication,
  getCurrentUser
};
