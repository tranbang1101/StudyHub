import crypto from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { initializeDatabase } from '../../src/database/migrator';
import { createLearnerAccount } from '../../src/services/authService';
import * as authSessions from '../../src/services/authSessionService';

describe('Cross-host Portal handoff authorization codes', () => {
  const { db, appliedMigrations } = initializeDatabase(':memory:');

  afterAll(() => {
    if (db.open) db.close();
  });

  it('adds audience/client binding columns without rewriting prior migrations', () => {
    expect(appliedMigrations).toContain('017');
    const columns = db.prepare('PRAGMA table_info(auth_handoff_tokens)').all().map((column) => column.name);
    expect(columns).toContain('audience');
    expect(columns).toContain('client_id');
    expect(db.prepare('SELECT name FROM schema_migrations WHERE version = ?').get('011').name)
      .toBe('portal_auth_handoff');
  });

  it('stores only a hashed short-lived code and requires exact client/audience binding before one-use consume', () => {
    const userId = createLearnerAccount(db, {
      email: `handoff-${Date.now()}@example.test`,
      fullName: 'Handoff Learner',
      password: 'a-secure-passphrase',
      emailVerified: true
    });
    const familyId = authSessions.createSessionFamily(db, userId);
    const audience = 'https://portal.studyhub.example';
    const clientId = authSessions.PORTAL_CLIENT_ID;
    const rawCode = authSessions.createHandoffToken(db, {
      userId,
      familyId,
      targetPath: '/portal',
      audience,
      clientId
    });
    const stored = db.prepare('SELECT * FROM auth_handoff_tokens WHERE audience = ?').get(audience);
    expect(stored.token_hash).toBe(crypto.createHash('sha256').update(rawCode).digest('hex'));
    expect(stored.token_hash).not.toBe(rawCode);
    expect(stored.client_id).toBe(clientId);
    expect(stored.expires_at - Date.now()).toBeGreaterThan(0);
    expect(stored.expires_at - Date.now()).toBeLessThanOrEqual(authSessions.HANDOFF_TTL_MS);
    expect(authSessions.consumeHandoffToken(db, rawCode, {
      audience: 'https://attacker.example',
      clientId
    })).toBeNull();
    expect(authSessions.consumeHandoffToken(db, rawCode, {
      audience,
      clientId: 'another-client'
    })).toBeNull();

    expect(authSessions.consumeHandoffToken(db, rawCode, { audience, clientId })).toMatchObject({
      userId,
      familyId,
      targetPath: '/portal',
      roleCode: 'learner'
    });
    expect(authSessions.consumeHandoffToken(db, rawCode, { audience, clientId })).toBeNull();
  });

  it('rejects invalid redirect destinations and expired handoff codes', () => {
    const userId = createLearnerAccount(db, {
      email: `handoff-expired-${Date.now()}@example.test`,
      fullName: 'Expired Handoff Learner',
      password: 'a-secure-passphrase',
      emailVerified: true
    });
    const familyId = authSessions.createSessionFamily(db, userId);
    const now = 10_000;
    expect(() => authSessions.createHandoffToken(db, {
      userId,
      familyId,
      targetPath: 'https://attacker.example/',
      audience: 'https://portal.studyhub.example',
      clientId: authSessions.PORTAL_CLIENT_ID
    }, now)).toThrow('Invalid Portal handoff destination');
    const rawCode = authSessions.createHandoffToken(db, {
      userId,
      familyId,
      targetPath: '/portal',
      audience: 'https://portal.studyhub.example',
      clientId: authSessions.PORTAL_CLIENT_ID
    }, now);
    expect(authSessions.consumeHandoffToken(db, rawCode, {
      audience: 'https://portal.studyhub.example',
      clientId: authSessions.PORTAL_CLIENT_ID
    }, now + authSessions.HANDOFF_TTL_MS)).toBeNull();
  });
});
