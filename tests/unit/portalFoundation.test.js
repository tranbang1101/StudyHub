import crypto from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import http from 'node:http';
import { createApp } from '../../src/app';
import { initializeDatabase } from '../../src/database/migrator';
import { loadConfig } from '../../src/config/env';
import { createLearnerAccount } from '../../src/services/authService';

describe('Separate Website and Portal host foundation', () => {
  let app;
  let db;
  let server;
  let baseUrl;
  let port;

  beforeAll(async () => {
    db = initializeDatabase(':memory:').db;
    const config = loadConfig({
      NODE_ENV: 'test', DB_PATH: ':memory:', SESSION_SECRET: 'portal-foundation-test-secret',
      PUBLIC_APP_URL: 'http://studyhub.local', PORTAL_APP_URL: 'http://studyhub.app.local'
    });
    app = createApp({ config, db });
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        port = server.address().port;
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise((resolve) => server.close(resolve));
    app.locals.sessionStore.close();
    if (db?.open) db.close();
  });

  function call(path, host, options = {}) {
    return new Promise((resolve, reject) => {
      const request = http.request({
        hostname: '127.0.0.1', port, path,
        method: options.method || 'GET',
        headers: { ...(options.headers || {}), host }
      }, (response) => {
        const chunks = [];
        response.on('data', (chunk) => chunks.push(chunk));
        response.on('end', () => {
          const body = Buffer.concat(chunks).toString('utf8');
          resolve({
            status: response.statusCode,
            headers: { get: (name) => {
              const value = response.headers[name.toLowerCase()];
              return Array.isArray(value) ? value[0] : value || null;
            },
            getSetCookie: () => {
              const value = response.headers['set-cookie'];
              return Array.isArray(value) ? value : value ? [value] : [];
            } },
            text: async () => body
          });
        });
      });
      request.on('error', reject);
      request.end(options.body instanceof URLSearchParams ? options.body.toString() : options.body);
    });
  }

  it('keeps Portal routes off the public host and routes public pages back to the Website', async () => {
    const protectedPage = await call('/portal', 'studyhub.local');
    expect(protectedPage.status).toBe(302);
    expect(protectedPage.headers.get('location')).toBe('http://studyhub.local/auth/portal?next=%2Fportal');

    const publicPageOnPortal = await call('/courses', 'studyhub.app.local');
    expect(publicPageOnPortal.status).toBe(302);
    expect(publicPageOnPortal.headers.get('location')).toBe('http://studyhub.local/courses');

    const aiIntroduction = await call('/ai', 'studyhub.local');
    expect(aiIntroduction.status).toBe(200);
    expect(await aiIntroduction.text()).toContain('href="http://studyhub.app.local/ai/workspace"');

    const oldEnrollmentPost = await call('/courses/course-a/enroll', 'studyhub.local', {
      method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: ''
    });
    expect(oldEnrollmentPost.status).toBe(303);
    expect(oldEnrollmentPost.headers.get('location')).toBe('http://studyhub.local/auth/portal?next=%2Fportal%2Fcourses%2Fcourse-a');
  });

  it('creates a one-use Portal session from Website authentication and revokes both host sessions on logout', async () => {
    const email = `portal-${Date.now()}@example.test`;
    createLearnerAccount(db, {
      email,
      fullName: 'Portal Learner',
      password: 'a-secure-passphrase',
      emailVerified: true
    });
    const loginPage = await call('/login?next=http%3A%2F%2Fstudyhub.app.local%2Fportal', 'studyhub.local');
    expect(loginPage.status).toBe(200);
    const loginHtml = await loginPage.text();
    const csrfToken = loginHtml.match(/name="_csrf" value="([^"]+)"/)[1];
    const initialCookie = loginPage.headers.get('set-cookie').split(';')[0];

    const login = await call('/login', 'studyhub.local', {
      method: 'POST',
      headers: { cookie: initialCookie, 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        _csrf: csrfToken, email, password: 'a-secure-passphrase',
        next: 'http://studyhub.app.local/portal'
      })
    });
    expect(login.status, await login.text()).toBe(200);
    const handoffHtml = await login.text();
    expect(handoffHtml).toContain('http://studyhub.app.local/auth/consume');
    const handoffToken = handoffHtml.match(/name="handoffToken" value="([^"]+)"/)[1];
    const publicCookie = login.headers.getSetCookie().find((value) => value.startsWith('studyhub.sid=')).split(';')[0];
    expect(publicCookie).not.toBe(initialCookie);
    expect(login.headers.get('location')).toBeNull();
    expect(handoffHtml).not.toContain('?handoffToken=');
    const csp = login.headers.get('content-security-policy');
    const nonce = csp.match(/'nonce-([^']+)'/)?.[1];
    expect(nonce).toBeTruthy();
    expect(handoffHtml).toContain(`<script nonce="${nonce}">`);
    const storedCode = db.prepare('SELECT * FROM auth_handoff_tokens').get();
    expect(storedCode.token_hash).toBe(crypto.createHash('sha256').update(handoffToken).digest('hex'));
    expect(storedCode.audience).toBe('http://studyhub.app.local');
    expect(storedCode.client_id).toBe('studyhub-portal');

    const wrongOrigin = await call('/auth/consume', 'studyhub.app.local', {
      method: 'POST',
      headers: { origin: 'http://attacker.local', 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ handoffToken })
    });
    expect(wrongOrigin.status).toBe(403);
    const wrongPort = await call('/auth/consume', 'studyhub.app.local:4444', {
      method: 'POST',
      headers: { origin: 'http://studyhub.local', 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ handoffToken })
    });
    expect(wrongPort.status).toBe(403);

    const consumed = await call('/auth/consume', 'studyhub.app.local', {
      method: 'POST',
      headers: { origin: 'http://studyhub.local', 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ handoffToken })
    });
    expect(consumed.status).toBe(303);
    expect(consumed.headers.get('location')).toBe('/portal');
    const portalSetCookie = consumed.headers.getSetCookie().find((value) => value.startsWith('studyhub.sid='));
    const portalCookie = portalSetCookie.split(';')[0];
    expect(portalSetCookie).not.toContain('Domain=');
    expect(portalSetCookie).toContain('HttpOnly');
    expect(portalSetCookie).toContain('SameSite=Lax');

    const portalPage = await call('/portal', 'studyhub.app.local', { headers: { cookie: portalCookie } });
    expect(portalPage.status).toBe(200);
    const portalHtml = await portalPage.text();
    expect(portalHtml).toContain('Portal Learner');

    const replayed = await call('/auth/consume', 'studyhub.app.local', {
      method: 'POST',
      headers: { origin: 'http://studyhub.local', 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ handoffToken })
    });
    expect(replayed.status).toBe(403);

    const logoutCsrf = portalHtml.match(/name="_csrf" value="([^"]+)"/)[1];
    const logout = await call('/logout', 'studyhub.app.local', {
      method: 'POST',
      headers: { cookie: portalCookie, 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ _csrf: logoutCsrf })
    });
    expect(logout.status).toBe(302);

    const websiteAfterLogout = await call('/', 'studyhub.local', { headers: { cookie: publicCookie } });
    expect(websiteAfterLogout.status).toBe(200);
    expect(await websiteAfterLogout.text()).not.toContain('Portal Learner');
    const portalAfterLogout = await call('/portal', 'studyhub.app.local', { headers: { cookie: portalCookie } });
    expect(portalAfterLogout.status).toBe(302);
    expect(portalAfterLogout.headers.get('location')).toContain('/login?next=');
  });

  it('does not mint a Portal ticket for a role-incompatible or untrusted destination', async () => {
    const { getPostAuthDestination } = await import('../../src/controllers/authController');
    const config = loadConfig({ PUBLIC_APP_URL: 'http://studyhub.local', PORTAL_APP_URL: 'http://studyhub.app.local' });
    expect(getPostAuthDestination('http://studyhub.app.local/admin', 'learner', config)).toEqual({ surface: 'public', path: '/' });
    expect(getPostAuthDestination('https://attacker.example/portal', 'learner', config)).toEqual({ surface: 'public', path: '/' });
    expect(getPostAuthDestination('http://studyhub.app.local/portal', 'learner', config)).toEqual({ surface: 'portal', path: '/portal' });
  });
});
