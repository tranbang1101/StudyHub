import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createApp } from '../../src/app';
import { loadConfig } from '../../src/config/env';
import { initializeDatabase } from '../../src/database/migrator';

describe('Phase 1 Design System Route & Static Assets', () => {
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

  it('renders /design-system with brand tokens and component sections', async () => {
    const res = await fetch(`${baseUrl}/design-system`);
    const html = await res.text();

    expect(res.status).toBe(200);
    expect(html).toContain('StudyHub Component Library');
    expect(html).toContain('#336BCC');
    expect(html).toContain('#6558D3');
    expect(html).toContain('Portal Layout Shell');
  });

  it('serves Phase 1 CSS, font stylesheet, and UI script assets', async () => {
    const paths = [
      '/assets/css/fonts.css',
      '/assets/css/tokens.css',
      '/assets/css/base.css',
      '/assets/css/components.css',
      '/assets/js/ui.js'
    ];

    for (const assetPath of paths) {
      const res = await fetch(`${baseUrl}${assetPath}`);
      expect(res.status).toBe(200);
    }
  });
});
