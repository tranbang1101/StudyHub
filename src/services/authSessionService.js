const crypto = require('crypto');

const HANDOFF_TTL_MS = 60_000;
const PORTAL_CLIENT_ID = 'studyhub-portal';

function createSessionFamily(db, userId) {
  const familyId = crypto.randomBytes(32).toString('hex');
  db.prepare('INSERT INTO auth_session_families (id, user_id) VALUES (?, ?)').run(familyId, userId);
  return familyId;
}

function isSessionFamilyActive(db, familyId, userId) {
  return Boolean(db.prepare(`
    SELECT 1 FROM auth_session_families
    WHERE id = ? AND user_id = ? AND revoked_at IS NULL
  `).get(familyId, userId));
}

function createHandoffToken(db, { userId, familyId, targetPath, audience, clientId }, now = Date.now()) {
  const allowedAudience = normalizeOrigin(audience);
  if (!allowedAudience || clientId !== PORTAL_CLIENT_ID || !isAllowedPortalPath(targetPath, 'learner')
    && !isAllowedPortalPath(targetPath, 'lecturer') && !isAllowedPortalPath(targetPath, 'admin')) {
    throw new Error('Invalid Portal handoff destination.');
  }
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashToken(rawToken);
  const expiresAt = now + HANDOFF_TTL_MS;

  db.transaction(() => {
    const family = db.prepare(`
      SELECT 1 FROM auth_session_families
      WHERE id = ? AND user_id = ? AND revoked_at IS NULL
    `).get(familyId, userId);
    if (!family) throw new Error('The authenticated session is no longer active.');

    db.prepare(`
      INSERT INTO auth_handoff_tokens (token_hash, user_id, family_id, target_path, expires_at, audience, client_id)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(tokenHash, userId, familyId, targetPath, expiresAt, allowedAudience, clientId);
    db.prepare('DELETE FROM auth_handoff_tokens WHERE expires_at <= ? OR consumed_at IS NOT NULL').run(now);
  })();

  return rawToken;
}

function consumeHandoffToken(db, rawToken, { audience, clientId } = {}, now = Date.now()) {
  if (typeof rawToken !== 'string' || rawToken.length < 40 || rawToken.length > 100) return null;
  const allowedAudience = normalizeOrigin(audience);
  if (!allowedAudience || clientId !== PORTAL_CLIENT_ID) return null;
  const tokenHash = hashToken(rawToken);

  return db.transaction(() => {
    const record = db.prepare(`
      SELECT t.user_id, t.family_id, t.target_path, f.revoked_at,
        t.audience, t.client_id, u.status, u.email_verified_at, r.code AS role_code
      FROM auth_handoff_tokens t
      JOIN auth_session_families f ON f.id = t.family_id AND f.user_id = t.user_id
      JOIN users u ON u.id = t.user_id
      JOIN roles r ON r.id = u.role_id
      WHERE t.token_hash = ? AND t.audience = ? AND t.client_id = ?
        AND t.consumed_at IS NULL AND t.expires_at > ?
    `).get(tokenHash, allowedAudience, clientId, now);
    if (!record || record.revoked_at || record.status !== 'active' || !record.email_verified_at
      || !isAllowedPortalPath(record.target_path, record.role_code)) return null;

    const changed = db.prepare(`
      UPDATE auth_handoff_tokens SET consumed_at = ?
      WHERE token_hash = ? AND audience = ? AND client_id = ?
        AND consumed_at IS NULL AND expires_at > ?
    `).run(now, tokenHash, allowedAudience, clientId, now).changes;
    if (changed !== 1) return null;

    return {
      userId: record.user_id,
      familyId: record.family_id,
      targetPath: record.target_path,
      roleCode: record.role_code
    };
  })();
}

function revokeSessionFamily(db, familyId, userId) {
  if (!familyId) return false;
  return db.prepare(`
    UPDATE auth_session_families SET revoked_at = CURRENT_TIMESTAMP
    WHERE id = ? AND user_id = ? AND revoked_at IS NULL
  `).run(familyId, userId).changes === 1;
}

function isAllowedPortalPath(targetPath, roleCode) {
  if (typeof targetPath !== 'string' || !targetPath.startsWith('/') || targetPath.startsWith('//') || targetPath.includes('\\')) return false;
  const pathname = targetPath.split(/[?#]/, 1)[0];
  if (pathname === '/profile' || pathname === '/ai/workspace' || pathname.startsWith('/ai/workspace/')) return Boolean(['learner', 'lecturer', 'admin'].includes(roleCode));
  if (roleCode === 'learner') return pathname === '/portal' || pathname.startsWith('/portal/');
  if (roleCode === 'lecturer') return pathname === '/lecturer' || pathname.startsWith('/lecturer/');
  if (roleCode === 'admin') return pathname === '/admin' || pathname.startsWith('/admin/');
  return false;
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function normalizeOrigin(value) {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password
      || url.origin !== value || url.pathname !== '/' || url.search || url.hash) return null;
    return url.origin;
  } catch {
    return null;
  }
}

module.exports = {
  HANDOFF_TTL_MS,
  PORTAL_CLIENT_ID,
  createSessionFamily,
  isSessionFamilyActive,
  createHandoffToken,
  consumeHandoffToken,
  revokeSessionFamily,
  isAllowedPortalPath
};
