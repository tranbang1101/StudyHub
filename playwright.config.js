const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:3100',
    trace: 'on-first-retry'
  },
  projects: [
    {
      name: 'desktop-chromium',
      use: {
        browserName: 'chromium',
        viewport: { width: 1440, height: 900 }
      }
    },
    {
      name: 'tablet-chromium',
      use: {
        browserName: 'chromium',
        viewport: { width: 768, height: 1024 }
      }
    },
    {
      name: 'laptop-chromium',
      testMatch: ['public-pages.spec.js', 'learner-portal.spec.js', 'lecturer-portal.spec.js', 'admin-portal.spec.js', 'smoke.spec.js'],
      grep: /shows the redesigned home hero|keeps the redesigned learner dashboard|keeps learner portal screens|keeps lecturer workspace screens|keeps admin screens|renders public course details|keeps course, directory and profile layouts|About and AI public pages render and link back into the ecosystem|all public pages avoid horizontal overflow/,
      use: {
        browserName: 'chromium',
        viewport: { width: 1024, height: 768 }
      }
    },
    {
      name: 'mobile-chromium',
      use: {
        browserName: 'chromium',
        viewport: { width: 390, height: 844 }
      }
    }
  ],
  webServer: {
    command: 'node --expose-gc src/app.js',
    port: 3100,
    reuseExistingServer: true,
    timeout: 30000,
    env: {
      NODE_ENV: 'test',
      PORT: '3100',
      APP_NAME: 'StudyHub',
      APP_URL: 'http://127.0.0.1:3100',
      PUBLIC_APP_URL: 'http://studyhub.local:3100',
      PORTAL_APP_URL: 'http://studyhub.app.local:3100',
      DB_PATH: 'data/studyhub.e2e.db',
      SESSION_SECRET: 'studyhub-e2e-test-secret'
    }
  }
});
