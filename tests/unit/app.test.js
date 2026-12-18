import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import http from 'node:http';
import { createApp } from '../../src/app';
import { loadConfig } from '../../src/config/env';
import { initializeDatabase } from '../../src/database/migrator';
import { createLearnerAccount } from '../../src/services/authService';
import { createAuthRateLimiter } from '../../src/services/authRateLimiter';

describe('Express Application Public Website', () => {
  let server;
  let baseUrl;
  let db;
  let app;
  let config;

  beforeAll(async () => {
    const init = initializeDatabase(':memory:');
    db = init.db;
    config = loadConfig({ NODE_ENV: 'test', DB_PATH: ':memory:', SESSION_SECRET: 'unit-test-secret', TRUST_PROXY: 'false', COOKIE_SECURE: 'false' });
    app = createApp({ config, db });
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const address = server.address();
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise((resolve) => server.close(resolve));
    if (db && db.open) db.close();
  });

  it('renders the home page with a database-backed course section without unconfirmed prices or quotas', async () => {
    const res = await fetch(`${baseUrl}/`);
    const html = await res.text();
    expect(res.status).toBe(200);
    expect(html).toContain('StudyHub');
    expect(html).toContain('Kết nối tri thức, kiến tạo hành trình học tập.');
    expect((html.match(/<section\b/g) || []).length).toBe(14);
    expect(html).toContain('Quyền lợi và giá chưa được công bố');
    expect(html).toContain('Quyền lợi, giá, hạn mức AI và chu kỳ đặt lại');
    expect(html).not.toContain('hạn mức AI cao hơn');
    expect(html).not.toContain('Giá đang được cập nhật');
    expect(html).not.toMatch(/\d+\s*(?:đ|₫|lượt AI)/i);
  });

  it.each([
    ['/about', 'Về StudyHub'],
    ['/ai', 'StudyHub AI'],
    ['/contact', 'Thông tin liên hệ chưa được công bố'],
    ['/privacy-policy', 'Chính sách chưa được công bố'],
    ['/terms-of-service', 'Điều khoản chưa được công bố']
  ])('renders the public page %s', async (path, expectedText) => {
    const res = await fetch(`${baseUrl}${path}`);
    const html = await res.text();
    expect(res.status).toBe(200);
    expect(html).toContain(expectedText);
    expect(html).toContain('id="main-content"');
  });

  it('returns healthy status from /health and /api/health', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.status).toBe('ok');
    expect(body.database.connected).toBe(true);
    expect(body.database.migrationsApplied).toBeGreaterThanOrEqual(1);
  });

  it('sets baseline browser security headers on application responses', async () => {
    const res = await fetch(`${baseUrl}/`);
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('x-frame-options')).toBe('DENY');
    expect(res.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
    const policy = res.headers.get('content-security-policy');
    expect(policy).toContain("default-src 'self'");
    expect(policy).toContain("script-src 'self' 'nonce-");
    expect(policy).toContain("style-src 'self' 'unsafe-inline'");
    expect(policy).toContain("form-action 'self'");
    expect(policy).toContain("object-src 'none'");
    expect(policy).not.toContain("'unsafe-eval'");
    expect(policy).not.toMatch(/script-src[^;]*'unsafe-inline'/);
    const nonce = policy.match(/'nonce-([^']+)'/)?.[1];
    expect(nonce).toBeTruthy();
    const next = await fetch(`${baseUrl}/`);
    expect(next.headers.get('content-security-policy')).not.toContain(`'nonce-${nonce}'`);
  });

  it('sets Secure, HttpOnly and SameSite=Lax on the session cookie only behind the configured HTTPS proxy', async () => {
    const secureApp = createApp({
      config: loadConfig({ NODE_ENV: 'development', DB_PATH: ':memory:', TRUST_PROXY: 'loopback', COOKIE_SECURE: 'true' }),
      db
    });
    const secureServer = await new Promise((resolve) => {
      const instance = secureApp.listen(0, '127.0.0.1', () => resolve(instance));
    });
    const secureUrl = `http://127.0.0.1:${secureServer.address().port}/login`;
    try {
      const forwardedHttps = await fetch(secureUrl, { headers: { 'x-forwarded-proto': 'https' } });
      const cookie = forwardedHttps.headers.get('set-cookie') || '';
      expect(cookie).toContain('Secure');
      expect(cookie).toContain('HttpOnly');
      expect(cookie).toContain('SameSite=Lax');

      const directHttp = await fetch(secureUrl);
      expect(directHttp.headers.get('set-cookie')).toBeNull();
    } finally {
      await new Promise((resolve) => secureServer.close(resolve));
      secureApp.locals.sessionStore.close();
    }
  });

  it('sets HSTS only for HTTPS production requests and rejects unknown production hosts', async () => {
    const config = loadConfig({
      NODE_ENV: 'production',
      DB_PATH: ':memory:',
      SESSION_SECRET: 'p'.repeat(32),
      PUBLIC_APP_URL: 'https://studyhub.example.test',
      PORTAL_APP_URL: 'https://portal.studyhub.example.test',
      TRUST_PROXY: 'loopback'
    });
    const productionApp = createApp({ config, db });
    const productionServer = await new Promise((resolve) => {
      const instance = productionApp.listen(0, '127.0.0.1', () => resolve(instance));
    });
    const request = (host, forwardedProto) => new Promise((resolve, reject) => {
      const headers = { host };
      if (forwardedProto) headers['x-forwarded-proto'] = forwardedProto;
      const response = http.get({
        hostname: '127.0.0.1',
        port: productionServer.address().port,
        path: '/health',
        headers
      }, (res) => {
        res.resume();
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers }));
      });
      response.on('error', reject);
    });

    try {
      const secure = await request('studyhub.example.test', 'https');
      expect(secure.status).toBe(200);
      expect(secure.headers['strict-transport-security']).toBe('max-age=31536000');
      const insecure = await request('studyhub.example.test');
      expect(insecure.status).toBe(200);
      expect(insecure.headers['strict-transport-security']).toBeUndefined();
      const untrustedHost = await request('attacker.example', 'https');
      expect(untrustedHost.status).toBe(421);
    } finally {
      await new Promise((resolve) => productionServer.close(resolve));
      productionApp.locals.sessionStore.close();
    }
  });

  it('authenticates an existing Learner, edits a profile, signs out, and prevents CSRF-free changes', async () => {
    const email = `learner-${Date.now()}@example.test`;
    createLearnerAccount(db, {
      email,
      fullName: 'Learner Test',
      password: 'a-secure-passphrase',
      emailVerified: true
    });
    const loginPage = await fetch(`${baseUrl}/login`);
    const loginHtml = await loginPage.text();
    const csrfToken = loginHtml.match(/name="_csrf" value="([^"]+)"/)[1];
    let cookie = loginPage.headers.get('set-cookie').split(';')[0];

    const noCsrf = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { cookie, 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ email, fullName: 'Learner Test', password: 'a-secure-passphrase', confirmPassword: 'a-secure-passphrase' }),
      redirect: 'manual'
    });
    expect(noCsrf.status).toBe(403);

    const login = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { cookie, 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        _csrf: csrfToken,
        email,
        password: 'a-secure-passphrase'
      }),
      redirect: 'manual'
    });
    expect(login.status).toBe(302);
    expect(login.headers.get('location')).toBe('/');
    cookie = login.headers.getSetCookie().find((value) => value.startsWith('studyhub.sid=')).split(';')[0];

    const profilePage = await fetch(`${baseUrl}/profile`, { headers: { cookie } });
    const profileHtml = await profilePage.text();
    expect(profilePage.status).toBe(200);
    expect(profileHtml).toContain('Learner Test');
    expect(profileHtml).toContain('Gói Free');
    const profileCsrf = profileHtml.match(/name="_csrf" value="([^"]+)"/)[1];

    const unauthenticatedJson = await fetch(`${baseUrl}/ai/workspace/conversations`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'No session' }),
      redirect: 'manual'
    });
    expect(unauthenticatedJson.status).toBe(401);
    expect((await unauthenticatedJson.json()).status).toBe('error');
    const forbiddenJson = await fetch(`${baseUrl}/ai/workspace/connection-test`, {
      method: 'POST',
      headers: { cookie, 'content-type': 'application/json', 'x-csrf-token': profileCsrf },
      body: JSON.stringify({}),
      redirect: 'manual'
    });
    expect(forbiddenJson.status).toBe(403);
    expect((await forbiddenJson.json()).status).toBe('error');

    const missingHeader = await fetch(`${baseUrl}/profile`, {
      method: 'POST',
      headers: { cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ fullName: 'Must Not Change', bio: '' }),
      redirect: 'manual'
    });
    expect(missingHeader.status).toBe(403);
    const wrongHeader = await fetch(`${baseUrl}/profile`, {
      method: 'POST',
      headers: { cookie, 'content-type': 'application/json', 'x-csrf-token': 'wrong-token' },
      body: JSON.stringify({ fullName: 'Must Not Change', bio: '' }),
      redirect: 'manual'
    });
    expect(wrongHeader.status).toBe(403);
    const update = await fetch(`${baseUrl}/profile`, {
      method: 'POST',
      headers: { cookie, 'content-type': 'application/json', 'x-csrf-token': profileCsrf },
      body: JSON.stringify({ fullName: 'Updated Learner', bio: 'A short profile.' }),
      redirect: 'manual'
    });
    expect(update.status).toBe(302);
    const updatedProfile = await fetch(`${baseUrl}/profile?saved=1`, { headers: { cookie } });
    const updatedProfileHtml = await updatedProfile.text();
    expect(updatedProfileHtml).toContain('Updated Learner');

    const logoutCsrf = updatedProfileHtml.match(/name="_csrf" value="([^"]+)"/);
    const logout = await fetch(`${baseUrl}/logout`, {
      method: 'POST',
      headers: { cookie, 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ _csrf: logoutCsrf[1] }),
      redirect: 'manual'
    });
    expect(logout.status).toBe(302);
    expect(logout.headers.get('location')).toBe('/login?loggedOut=1');
    const afterLogout = await fetch(`${baseUrl}/profile`, { headers: { cookie }, redirect: 'manual' });
    expect(afterLogout.status).toBe(302);
    expect(afterLogout.headers.get('location')).toMatch(/^\/login\?/);
  });

  it('requires CSRF on test-only account fixtures and ignores attempted role elevation', async () => {
    const loginPage = await fetch(`${baseUrl}/login`);
    const html = await loginPage.text();
    const csrfToken = html.match(/name="_csrf" value="([^"]+)"/)[1];
    const cookie = loginPage.headers.get('set-cookie').split(';')[0];
    const email = `fixture-role-${Date.now()}@example.test`;
    const data = {
      fullName: 'Fixture Role Guard',
      email,
      password: 'a-secure-passphrase',
      confirmPassword: 'a-secure-passphrase',
      emailVerified: true,
      role: 'admin'
    };

    const denied = await fetch(`${baseUrl}/__test/users`, {
      method: 'POST',
      headers: { cookie, 'content-type': 'application/json' },
      body: JSON.stringify(data),
      redirect: 'manual'
    });
    expect(denied.status).toBe(403);

    const created = await fetch(`${baseUrl}/__test/users`, {
      method: 'POST',
      headers: { cookie, 'content-type': 'application/json', 'x-csrf-token': csrfToken },
      body: JSON.stringify(data),
      redirect: 'manual'
    });
    expect(created.status).toBe(201);
    const user = db.prepare(`
      SELECT r.code AS role_code FROM users u JOIN roles r ON r.id = u.role_id WHERE u.email = ?
    `).get(email);
    expect(user.role_code).toBe('learner');
  });

  it('rate-limits password-reset requests without disclosing account existence', async () => {
    app.locals.authRateLimiter = createAuthRateLimiter(config.sessionSecret);
    const forgotPage = await fetch(`${baseUrl}/forgot-password`);
    const html = await forgotPage.text();
    const csrfToken = html.match(/name="_csrf" value="([^"]+)"/)[1];
    const cookie = forgotPage.headers.get('set-cookie').split(';')[0];
    const makeRequest = () => fetch(`${baseUrl}/forgot-password`, {
      method: 'POST',
      headers: { cookie, 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ _csrf: csrfToken, email: `unknown-${Date.now()}@example.test` }),
      redirect: 'manual'
    });

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await makeRequest();
      expect(response.status).toBe(200);
      expect(await response.text()).toContain('Nếu địa chỉ này có tài khoản');
    }
    const limited = await makeRequest();
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get('retry-after'))).toBeGreaterThan(0);
    expect(limited.headers.get('cache-control')).toBe('no-store');
  });

  it('keeps public registration paused and ignores role injection without creating an account', async () => {
    const email = `role-test-${Date.now()}@example.test`;
    const registerPage = await fetch(`${baseUrl}/register`);
    const html = await registerPage.text();
    expect(registerPage.status).toBe(200);
    expect(html).toContain('Đăng ký đang tạm hoãn');
    expect(html).not.toContain('name="termsAccepted"');
    const token = html.match(/name="_csrf" value="([^"]+)"/)[1];
    const cookie = registerPage.headers.get('set-cookie').split(';')[0];
    const result = await fetch(`${baseUrl}/register`, {
      method: 'POST',
      headers: { cookie, 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ _csrf: token, email, fullName: 'No Admin', password: 'a-secure-passphrase', confirmPassword: 'a-secure-passphrase', role: 'admin' }),
      redirect: 'manual'
    });
    expect(result.status).toBe(503);
    expect(db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)).toBeUndefined();
  });

  it('returns 404 JSON for unknown /api routes and 404 HTML for unknown pages', async () => {
    const apiRes = await fetch(`${baseUrl}/api/does-not-exist`);
    expect(apiRes.status).toBe(404);
    expect((await apiRes.json()).status).toBe('error');
    const pageRes = await fetch(`${baseUrl}/non-existent-page`);
    expect(pageRes.status).toBe(404);
    expect(await pageRes.text()).toContain('404');
  });
});
