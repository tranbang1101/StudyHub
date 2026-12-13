import { describe, it, expect } from 'vitest';
import { initializeDatabase } from '../../src/database/migrator';
import { validateRegistration, createLearnerAccount, getCurrentUser, verifyPassword } from '../../src/services/authService';
import { requireAuth, requireRole } from '../../src/middlewares/auth';
import { getPostAuthPath, safeNextPath } from '../../src/controllers/authController';

describe('Authentication services and access control', () => {
  it('keeps post-auth redirects on safe same-origin paths and respects role areas', () => {
    expect(safeNextPath('/courses?q=js')).toBe('/courses?q=js');
    expect(safeNextPath('https://evil.example/steal')).toBe('/');
    expect(safeNextPath('//evil.example/steal')).toBe('/');
    expect(safeNextPath('/\\\\evil.example')).toBe('/');
    expect(safeNextPath('/%2f%2fevil.example')).toBe('/');
    expect(getPostAuthPath('/portal', 'learner')).toBe('/portal');
    expect(getPostAuthPath('/admin', 'admin')).toBe('/admin');
    expect(getPostAuthPath('/lecturer', 'lecturer')).toBe('/lecturer');
    expect(getPostAuthPath('/admin', 'learner')).toBe('/');
    expect(getPostAuthPath('', 'learner')).toBe('/');
  });

  it('validates registration and creates a password-hashed Learner on the Free tier', () => {
    const valid = validateRegistration({
      fullName: '  Study   Learner ',
      email: 'Learner@Example.test ',
      password: 'a-secure-passphrase',
      confirmPassword: 'a-secure-passphrase'
    });
    expect(valid.errors).toEqual({});
    expect(valid.normalizedName).toBe('Study Learner');
    expect(valid.normalizedEmail).toBe('learner@example.test');

    const invalid = validateRegistration({ fullName: 'A', email: 'bad', password: 'short', confirmPassword: 'different' });
    expect(Object.keys(invalid.errors)).toEqual(['fullName', 'email', 'password', 'confirmPassword']);

    const { db } = initializeDatabase(':memory:');
    const userId = createLearnerAccount(db, {
      fullName: valid.normalizedName,
      email: valid.normalizedEmail,
      password: 'a-secure-passphrase'
    });
    const user = getCurrentUser(db, userId);
    const stored = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(userId);

    expect(user.role_code).toBe('learner');
    expect(user.tier_code).toBe('free');
    expect(verifyPassword('a-secure-passphrase', stored.password_hash)).toBe(true);
    expect(stored.password_hash).not.toBe('a-secure-passphrase');
    db.close();
  });

  it('requires authentication and rejects users without an allowed role', () => {
    const createResponse = () => {
      const response = {};
      response.redirect = (url) => { response.redirected = url; return response; };
      response.status = (code) => { response.statusCode = code; return response; };
      response.render = (view) => { response.rendered = view; return response; };
      return response;
    };
    const res = createResponse();
    let nextCalled = false;
    requireAuth({ currentUser: null, originalUrl: '/profile' }, res, () => { nextCalled = true; });
    expect(res.redirected).toBe('/login?next=%2Fprofile');
    expect(nextCalled).toBe(false);

    const forbiddenResponse = createResponse();
    requireRole('admin')({ currentUser: { role_code: 'learner' }, originalUrl: '/admin' }, forbiddenResponse, () => { nextCalled = true; });
    expect(forbiddenResponse.statusCode).toBe(403);
    expect(forbiddenResponse.rendered).toBe('error');

    const allowedResponse = createResponse();
    requireRole('learner')({ currentUser: { role_code: 'learner' } }, allowedResponse, () => { nextCalled = true; });
    expect(nextCalled).toBe(true);
  });
});
