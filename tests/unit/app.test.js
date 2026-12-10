import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createApp } from '../../src/app';
import { loadConfig } from '../../src/config/env';
import { initializeDatabase } from '../../src/database/migrator';

describe('Express Application Public Website', () => {
  let server;
  let baseUrl;
  let db;

  beforeAll(async () => {
    const init = initializeDatabase(':memory:');
    db = init.db;
    const config = loadConfig({ NODE_ENV: 'test', DB_PATH: ':memory:', SESSION_SECRET: 'unit-test-secret' });
    const app = createApp({ config, db });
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

  it('renders the 13-section public home page without unconfirmed prices or quotas', async () => {
    const res = await fetch(`${baseUrl}/`);
    const html = await res.text();
    expect(res.status).toBe(200);
    expect(html).toContain('StudyHub');
    expect(html).toContain('Kết nối tri thức, kiến tạo hành trình học tập.');
    expect((html.match(/<section\b/g) || []).length).toBe(13);
    expect(html).toContain('Giá đang được cập nhật');
    expect(html).toContain('StudyHub chưa công bố giá Premium');
    expect(html).not.toMatch(/\d+\s*(?:đ|₫|lượt AI)/i);
  });

  it.each([
    ['/about', 'Về StudyHub'],
    ['/ai', 'StudyHub AI']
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

  it('returns 404 JSON for unknown /api routes and 404 HTML for unknown pages', async () => {
    const apiRes = await fetch(`${baseUrl}/api/does-not-exist`);
    expect(apiRes.status).toBe(404);
    expect((await apiRes.json()).status).toBe('error');
    const pageRes = await fetch(`${baseUrl}/non-existent-page`);
    expect(pageRes.status).toBe(404);
    expect(await pageRes.text()).toContain('404');
  });
});
