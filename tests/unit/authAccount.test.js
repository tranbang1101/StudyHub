import { describe, it, expect } from 'vitest';
import { initializeDatabase } from '../../src/database/migrator';
import { createLearnerAccount, verifyPassword } from '../../src/services/authService';
import * as accountService from '../../src/services/authAccountService';
import { createAuthEmailService } from '../../src/services/authEmailService';
import { loadConfig } from '../../src/config/env';
import { createSessionFamily } from '../../src/services/authSessionService';

function createDbAndUser(emailVerified = false) {
  const { db } = initializeDatabase(':memory:');
  const userId = createLearnerAccount(db, {
    fullName: 'Lifecycle Test',
    email: `lifecycle-${Date.now()}-${Math.random().toString(16).slice(2)}@example.test`,
    password: 'studyhub-lifecycle-old-password',
    emailVerified
  });
  return { db, userId };
}

describe('Authentication account lifecycle services', () => {
  it('stores only email-token hashes and consumes verification tokens once', () => {
    const { db, userId } = createDbAndUser();
    const rawToken = accountService.createEmailToken(db, userId, 'verify_email');
    const stored = db.prepare('SELECT token_hash, purpose FROM auth_email_tokens WHERE user_id = ?').get(userId);
    expect(stored.token_hash).not.toBe(rawToken);
    expect(stored.purpose).toBe('verify_email');
    expect(accountService.findEmailToken(db, rawToken, 'verify_email')).toBeTruthy();
    expect(accountService.verifyEmailToken(db, rawToken)).toBe(userId);
    expect(accountService.verifyEmailToken(db, rawToken)).toBeNull();
    expect(db.prepare('SELECT email_verified_at FROM users WHERE id = ?').get(userId).email_verified_at).toBeTruthy();
    db.close();
  });

  it('rejects expired email tokens and invalidates earlier resend tokens', () => {
    const { db, userId } = createDbAndUser();
    const first = accountService.createEmailToken(db, userId, 'verify_email', 1000);
    const second = accountService.createEmailToken(db, userId, 'verify_email', 1001);
    expect(accountService.findEmailToken(db, first, 'verify_email', 1002)).toBeNull();
    expect(accountService.findEmailToken(db, second, 'verify_email', 1002)).toBeTruthy();
    expect(accountService.findEmailToken(db, second, 'verify_email', 1001 + accountService.EMAIL_TOKEN_TTL_MS)).toBeNull();
    db.close();
  });

  it('resets the password once and revokes existing sessions and remembered devices', () => {
    const { db, userId } = createDbAndUser(true);
    const familyId = createSessionFamily(db, userId);
    const remembered = accountService.createRememberToken(db, userId, familyId, 5000);
    const expiredReset = accountService.createEmailToken(db, userId, 'password_reset', 5000);
    expect(accountService.resetPassword(db, expiredReset, 'studyhub-lifecycle-expired-password', 5000 + accountService.PASSWORD_RESET_TTL_MS)).toBeNull();
    const originalHash = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(userId).password_hash;
    expect(verifyPassword('studyhub-lifecycle-old-password', originalHash)).toBe(true);
    const resetToken = accountService.createEmailToken(db, userId, 'password_reset', 5000);
    expect(accountService.getRememberedAccount(db, remembered.token, 5001)).toMatchObject({ userId, familyId });
    expect(accountService.resetPassword(db, resetToken, 'studyhub-lifecycle-new-password', 5001)).toBe(userId);
    expect(accountService.resetPassword(db, resetToken, 'studyhub-lifecycle-new-password', 5002)).toBeNull();
    expect(accountService.getRememberedAccount(db, remembered.token, 5002)).toBeNull();
    const stored = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(userId);
    expect(verifyPassword('studyhub-lifecycle-new-password', stored.password_hash)).toBe(true);
    expect(verifyPassword('studyhub-lifecycle-old-password', stored.password_hash)).toBe(false);
    expect(db.prepare('SELECT revoked_at FROM auth_session_families WHERE id = ?').get(familyId).revoked_at).toBeTruthy();
    db.close();
  });

  it('expires and revokes remembered tokens and consumes Google state once', () => {
    const { db, userId } = createDbAndUser(true);
    const familyId = createSessionFamily(db, userId);
    const remembered = accountService.createRememberToken(db, userId, familyId, 1000);
    expect(accountService.getRememberedAccount(db, remembered.token, 1001)).toBeTruthy();
    expect(accountService.getRememberedAccount(db, remembered.token, remembered.expiresAt)).toBeNull();

    const state = accountService.createGoogleState(db, 1000);
    const stateHash = db.prepare('SELECT state_hash FROM google_oauth_states').get().state_hash;
    expect(stateHash).not.toBe(state);
    expect(accountService.consumeGoogleState(db, state, 1001)).toBe(true);
    expect(accountService.consumeGoogleState(db, state, 1002)).toBe(false);
    const expiredState = accountService.createGoogleState(db, 1000);
    expect(accountService.consumeGoogleState(db, expiredState, 1000 + accountService.GOOGLE_STATE_TTL_MS)).toBe(false);
    db.close();
  });

  it('creates a new Learner account only after Google consent and consumes the pending token once', () => {
    const { db } = createDbAndUser(true);
    const email = `google-new-${Date.now()}@example.test`;
    const subject = `google-subject-${Date.now()}`;
    const token = accountService.createGooglePending(db, {
      subject,
      email,
      fullName: 'Google Profile Name'
    }, 5000);
    const stored = db.prepare('SELECT pending_hash FROM google_oauth_pending').get();
    expect(stored.pending_hash).not.toBe(token);
    expect(accountService.findGooglePending(db, token, 5001)).toMatchObject({ email, full_name: 'Google Profile Name' });

    const completed = accountService.completeGoogleSignup(db, token, {
      termsVersion: 'terms-test',
      privacyVersion: 'privacy-test'
    }, 5001);
    expect(completed).toMatchObject({ roleCode: 'learner' });
    expect(accountService.completeGoogleSignup(db, token, {
      termsVersion: 'terms-test',
      privacyVersion: 'privacy-test'
    }, 5002)).toBeNull();
    const user = db.prepare(`
      SELECT u.email, u.full_name, u.email_verified_at, u.password_hash, r.code AS role_code
      FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = ?
    `).get(completed.userId);
    expect(user).toMatchObject({ email, full_name: 'Google Profile Name', role_code: 'learner' });
    expect(user.email_verified_at).toBeTruthy();
    expect(user.password_hash).not.toContain('Google Profile Name');
    expect(db.prepare('SELECT terms_version, privacy_version FROM user_legal_acceptances WHERE user_id = ?')
      .get(completed.userId)).toEqual({ terms_version: 'terms-test', privacy_version: 'privacy-test' });
    expect(accountService.getGoogleAccount(db, subject)).toMatchObject({ id: completed.userId, email });
    db.close();
  });

  it('links Google to an existing account without replacing its password or profile', () => {
    const { db, userId } = createDbAndUser(false);
    const original = db.prepare('SELECT full_name, password_hash, role_id FROM users WHERE id = ?').get(userId);
    const subject = `google-existing-${Date.now()}`;
    const token = accountService.createGooglePending(db, {
      subject,
      email: db.prepare('SELECT email FROM users WHERE id = ?').get(userId).email,
      fullName: 'Different Google Name'
    }, 9000);
    const result = accountService.completeGoogleSignup(db, token, {
      termsVersion: 'terms-test',
      privacyVersion: 'privacy-test'
    }, 9001);
    expect(result).toMatchObject({ userId, roleCode: 'learner' });
    expect(db.prepare('SELECT full_name, password_hash, role_id FROM users WHERE id = ?').get(userId)).toEqual(original);
    expect(db.prepare('SELECT email_verified_at FROM users WHERE id = ?').get(userId).email_verified_at).toBeTruthy();
    expect(accountService.getGoogleAccount(db, subject)).toMatchObject({ id: userId });
    expect(db.prepare('SELECT 1 FROM user_legal_acceptances WHERE user_id = ?').get(userId)).toBeUndefined();
    db.close();
  });

  it('captures local verification email in test without SMTP or logging the token', async () => {
    const config = loadConfig({
      NODE_ENV: 'test',
      DB_PATH: ':memory:',
      SESSION_SECRET: 'auth-account-unit-test-secret',
      SMTP_HOST: '',
      SMTP_USER: '',
      SMTP_PASSWORD: '',
      SMTP_FROM: ''
    });
    const emailService = createAuthEmailService(config);
    await emailService.sendVerification({
      email: 'learner@example.test',
      fullName: 'Test Learner',
      url: 'http://localhost/verify-email/confirm?token=sample-token',
      language: 'en'
    });
    expect(emailService.getOutbox()).toHaveLength(1);
    expect(emailService.getOutbox()[0].subject).toBe('Verify your StudyHub email');
    expect(emailService.getOutbox()[0].text).toContain('sample-token');
  });

  it('requires explicit published legal-page versions before registration can be enabled', () => {
    expect(() => loadConfig({
      NODE_ENV: 'test',
      DB_PATH: ':memory:',
      SESSION_SECRET: 'auth-account-unit-test-secret',
      ACCOUNT_REGISTRATION_ENABLED: 'true',
      TERMS_OF_SERVICE_VERSION: 'v1',
      PRIVACY_POLICY_VERSION: 'v1'
    })).toThrow('Publish and version both legal pages');

    const config = loadConfig({
      NODE_ENV: 'test',
      DB_PATH: ':memory:',
      SESSION_SECRET: 'auth-account-unit-test-secret',
      ACCOUNT_REGISTRATION_ENABLED: 'true',
      TERMS_OF_SERVICE_PUBLISHED: 'true',
      PRIVACY_POLICY_PUBLISHED: 'true',
      TERMS_OF_SERVICE_VERSION: '2026-01',
      PRIVACY_POLICY_VERSION: '2026-01'
    });
    expect(config.accountRegistrationEnabled).toBe(true);
  });
});
