const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { createLearnerAccount } = require('./authService');

const EMAIL_TOKEN_TTL_MS = 60 * 60 * 1000;
const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000;
const REMEMBER_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const GOOGLE_STATE_TTL_MS = 10 * 60 * 1000;
const PASSWORD_COST = 12;

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function createEmailToken(db, userId, purpose, now = Date.now()) {
  if (!['verify_email', 'password_reset'].includes(purpose)) throw new Error('Unsupported authentication email token purpose.');
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const ttl = purpose === 'verify_email' ? EMAIL_TOKEN_TTL_MS : PASSWORD_RESET_TTL_MS;
  db.transaction(() => {
    db.prepare('DELETE FROM auth_email_tokens WHERE user_id = ? AND purpose = ?').run(userId, purpose);
    db.prepare('DELETE FROM auth_email_tokens WHERE expires_at <= ? OR used_at IS NOT NULL').run(now);
    db.prepare('INSERT INTO auth_email_tokens(token_hash, user_id, purpose, expires_at) VALUES(?, ?, ?, ?)')
      .run(hashToken(rawToken), userId, purpose, now + ttl);
  })();
  return rawToken;
}

function findEmailToken(db, rawToken, purpose, now = Date.now()) {
  if (typeof rawToken !== 'string' || rawToken.length < 40 || rawToken.length > 100) return null;
  return db.prepare(`
    SELECT t.user_id, u.email, u.full_name
    FROM auth_email_tokens t
    JOIN users u ON u.id = t.user_id
    WHERE t.token_hash = ? AND t.purpose = ? AND t.used_at IS NULL AND t.expires_at > ?
  `).get(hashToken(rawToken), purpose, now) || null;
}

function verifyEmailToken(db, rawToken, now = Date.now()) {
  if (typeof rawToken !== 'string' || rawToken.length < 40 || rawToken.length > 100) return null;
  return db.transaction(() => {
    const tokenHash = hashToken(rawToken);
    const record = db.prepare(`
      SELECT user_id FROM auth_email_tokens
      WHERE token_hash = ? AND purpose = 'verify_email' AND used_at IS NULL AND expires_at > ?
    `).get(tokenHash, now);
    if (!record) return null;
    const used = db.prepare(`
      UPDATE auth_email_tokens SET used_at = ?
      WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?
    `).run(now, tokenHash, now);
    if (used.changes !== 1) return null;
    db.prepare('UPDATE users SET email_verified_at = COALESCE(email_verified_at, CURRENT_TIMESTAMP), updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(record.user_id);
    return record.user_id;
  }).immediate();
}

function resetPassword(db, rawToken, password, now = Date.now()) {
  if (typeof rawToken !== 'string' || rawToken.length < 40 || rawToken.length > 100) return null;
  if (typeof password !== 'string' || password.length < 12 || password.length > 72 || Buffer.byteLength(password, 'utf8') > 72) return null;
  const passwordHash = bcrypt.hashSync(password, PASSWORD_COST);
  return db.transaction(() => {
    const tokenHash = hashToken(rawToken);
    const record = db.prepare(`
      SELECT user_id FROM auth_email_tokens
      WHERE token_hash = ? AND purpose = 'password_reset' AND used_at IS NULL AND expires_at > ?
    `).get(tokenHash, now);
    if (!record) return null;
    const used = db.prepare(`
      UPDATE auth_email_tokens SET used_at = ?
      WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?
    `).run(now, tokenHash, now);
    if (used.changes !== 1) return null;

    db.prepare('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(passwordHash, record.user_id);
    db.prepare('UPDATE auth_session_families SET revoked_at = CURRENT_TIMESTAMP WHERE user_id = ? AND revoked_at IS NULL')
      .run(record.user_id);
    db.prepare('UPDATE auth_remember_tokens SET revoked_at = CURRENT_TIMESTAMP WHERE user_id = ? AND revoked_at IS NULL')
      .run(record.user_id);
    db.prepare('DELETE FROM auth_email_tokens WHERE user_id = ? AND purpose = ? AND token_hash <> ?')
      .run(record.user_id, 'password_reset', tokenHash);
    return record.user_id;
  }).immediate();
}

function createRememberToken(db, userId, familyId, now = Date.now()) {
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const expiresAt = now + REMEMBER_TOKEN_TTL_MS;
  db.transaction(() => {
    db.prepare('DELETE FROM auth_remember_tokens WHERE expires_at <= ? OR revoked_at IS NOT NULL').run(now);
    db.prepare('INSERT INTO auth_remember_tokens(token_hash, user_id, family_id, expires_at) VALUES(?, ?, ?, ?)')
      .run(hashToken(rawToken), userId, familyId, expiresAt);
  })();
  return { token: rawToken, expiresAt };
}

function getRememberedAccount(db, rawToken, now = Date.now()) {
  if (typeof rawToken !== 'string' || rawToken.length < 40 || rawToken.length > 100) return null;
  const tokenHash = hashToken(rawToken);
  const record = db.prepare(`
    SELECT t.user_id, t.family_id, t.expires_at, u.status
    FROM auth_remember_tokens t
    JOIN auth_session_families f ON f.id = t.family_id AND f.user_id = t.user_id
    JOIN users u ON u.id = t.user_id
    WHERE t.token_hash = ? AND t.revoked_at IS NULL AND t.expires_at > ? AND f.revoked_at IS NULL
  `).get(tokenHash, now);
  if (!record || record.status !== 'active') {
    db.prepare('UPDATE auth_remember_tokens SET revoked_at = CURRENT_TIMESTAMP WHERE token_hash = ? AND revoked_at IS NULL')
      .run(tokenHash);
    return null;
  }
  return { userId: record.user_id, familyId: record.family_id, expiresAt: record.expires_at };
}

function revokeRememberToken(db, rawToken) {
  if (typeof rawToken !== 'string' || rawToken.length < 40 || rawToken.length > 100) return false;
  return db.prepare('UPDATE auth_remember_tokens SET revoked_at = CURRENT_TIMESTAMP WHERE token_hash = ? AND revoked_at IS NULL')
    .run(hashToken(rawToken)).changes === 1;
}

function revokeRememberTokensForFamily(db, familyId) {
  if (!familyId) return 0;
  return db.prepare('UPDATE auth_remember_tokens SET revoked_at = CURRENT_TIMESTAMP WHERE family_id = ? AND revoked_at IS NULL')
    .run(familyId).changes;
}

function createGoogleState(db, now = Date.now()) {
  const state = crypto.randomBytes(32).toString('base64url');
  db.prepare('DELETE FROM google_oauth_states WHERE expires_at <= ?').run(now);
  db.prepare('INSERT INTO google_oauth_states(state_hash, expires_at) VALUES(?, ?)')
    .run(hashToken(state), now + GOOGLE_STATE_TTL_MS);
  return state;
}

function consumeGoogleState(db, state, now = Date.now()) {
  if (typeof state !== 'string' || state.length < 40 || state.length > 100) return false;
  const stateHash = hashToken(state);
  return db.transaction(() => {
    const record = db.prepare('SELECT 1 FROM google_oauth_states WHERE state_hash = ? AND expires_at > ?')
      .get(stateHash, now);
    if (!record) return false;
    return db.prepare('DELETE FROM google_oauth_states WHERE state_hash = ? AND expires_at > ?')
      .run(stateHash, now).changes === 1;
  }).immediate();
}

function createGooglePending(db, { subject, email, fullName }, now = Date.now()) {
  const token = crypto.randomBytes(32).toString('base64url');
  const normalizedName = String(fullName || '').trim().replace(/\s+/g, ' ').slice(0, 100) || email.split('@')[0].slice(0, 100);
  db.prepare('DELETE FROM google_oauth_pending WHERE expires_at <= ?').run(now);
  db.prepare('INSERT INTO google_oauth_pending(pending_hash, provider_subject, email, full_name, expires_at) VALUES(?, ?, ?, ?, ?)')
    .run(hashToken(token), subject, email, normalizedName, now + GOOGLE_STATE_TTL_MS);
  return token;
}

function findGooglePending(db, token, now = Date.now()) {
  if (typeof token !== 'string' || token.length < 40 || token.length > 100) return null;
  return db.prepare(`
    SELECT provider_subject, email, full_name, expires_at
    FROM google_oauth_pending WHERE pending_hash = ? AND expires_at > ?
  `).get(hashToken(token), now) || null;
}

function completeGoogleSignup(db, token, legalAcceptance, now = Date.now()) {
  if (typeof token !== 'string' || token.length < 40 || token.length > 100) return null;
  const tokenHash = hashToken(token);
  return db.transaction(() => {
    const pending = db.prepare(`
      SELECT provider_subject, email, full_name
      FROM google_oauth_pending WHERE pending_hash = ? AND expires_at > ?
    `).get(tokenHash, now);
    if (!pending) return null;

    let user = findUserByEmail(db, pending.email);
    const linked = getGoogleAccount(db, pending.provider_subject);
    if (linked && user && linked.id !== user.id) return null;
    if (linked && !user) user = linked;
    if (user && user.status !== 'active') return null;
    if (!user) {
      user = {
        id: createLearnerAccount(db, {
          fullName: pending.full_name,
          email: pending.email,
          password: crypto.randomBytes(48).toString('base64url'),
          emailVerified: true,
          legalAcceptance
        }),
        role_code: 'learner'
      };
    } else {
      db.prepare('UPDATE users SET email_verified_at = COALESCE(email_verified_at, CURRENT_TIMESTAMP) WHERE id = ?')
        .run(user.id);
    }

    if (!linked && !linkGoogleAccount(db, user.id, pending.provider_subject, pending.email)) {
      const currentLink = getGoogleAccount(db, pending.provider_subject);
      if (!currentLink || currentLink.id !== user.id) throw new Error('Google identity could not be linked to the account.');
    }
    const removed = db.prepare('DELETE FROM google_oauth_pending WHERE pending_hash = ? AND expires_at > ?')
      .run(tokenHash, now);
    if (removed.changes !== 1) return null;
    return { userId: user.id, roleCode: user.role_code };
  }).immediate();
}

function getGoogleAccount(db, subject) {
  return db.prepare(`
    SELECT u.id, u.email, u.full_name, u.status, u.email_verified_at,
      r.code AS role_code
    FROM google_oauth_accounts g
    JOIN users u ON u.id = g.user_id
    JOIN roles r ON r.id = u.role_id
    WHERE g.provider_subject = ?
  `).get(subject);
}

function findUserByEmail(db, email) {
  return db.prepare(`
    SELECT u.id, u.email, u.full_name, u.status, u.email_verified_at, r.code AS role_code
    FROM users u JOIN roles r ON r.id = u.role_id
    WHERE u.email = ? COLLATE NOCASE
  `).get(email);
}

function linkGoogleAccount(db, userId, subject, email) {
  try {
    return db.prepare('INSERT INTO google_oauth_accounts(provider_subject, user_id, email) VALUES(?, ?, ?)')
      .run(subject, userId, email).changes === 1;
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_PRIMARYKEY' || error.code === 'SQLITE_CONSTRAINT_UNIQUE') return false;
    throw error;
  }
}

module.exports = {
  EMAIL_TOKEN_TTL_MS,
  PASSWORD_RESET_TTL_MS,
  REMEMBER_TOKEN_TTL_MS,
  GOOGLE_STATE_TTL_MS,
  hashToken,
  createEmailToken,
  findEmailToken,
  verifyEmailToken,
  resetPassword,
  createRememberToken,
  getRememberedAccount,
  revokeRememberToken,
  revokeRememberTokensForFamily,
  createGoogleState,
  consumeGoogleState,
  createGooglePending,
  findGooglePending,
  completeGoogleSignup,
  getGoogleAccount,
  findUserByEmail,
  linkGoogleAccount
};
