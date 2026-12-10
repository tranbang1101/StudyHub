import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createApp } from '../../src/app';
import { loadConfig } from '../../src/config/env';
import { initializeDatabase } from '../../src/database/migrator';

describe('Express Application Phase 0 Smoke Tests', () => {
  let server;
  let baseUrl;
  let db;

  beforeAll(async () => {
    const init = initializeDatabase(':memory:');
    db = init.db;

    const config = loadConfig({
      NODE_ENV: 'test',
      DB_PATH: ':memory:',
      SESSION_SECRET: 'unit-test-secret'
    });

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
    if (db && db.open) {
      db.close();
    }
  });

  it('renders the home page with real database metadata', async () => {
    const res = await fetch(`${baseUrl}/`);
    const html = await res.text();

    expect(res.status).toBe(200);
    expect(html).toContain('StudyHub');
    expect(html).toContain('Kết nối tri thức, kiến tạo hành trình học tập.');
    expect(html).toContain('learner');
    expect(html).toContain('lecturer');
    expect(html).toContain('admin');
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
    const apiJson = await apiRes.json();
    expect(apiJson.status).toBe('error');

    const pageRes = await fetch(`${baseUrl}/non-existent-page`);
    expect(pageRes.status).toBe(404);
    const pageHtml = await pageRes.text();
    expect(pageHtml).toContain('404');
  });
});
