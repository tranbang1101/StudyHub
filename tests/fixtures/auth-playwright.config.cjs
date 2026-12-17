const path = require('path');
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: path.resolve(__dirname, '../e2e'),
  testMatch: ['**/*.spec.js'],
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://studyhub.local:3102',
    trace: 'on-first-retry'
  },
  projects: [
    { name: 'desktop-chromium', use: { browserName: 'chromium', viewport: { width: 1440, height: 900 } } },
    { name: 'tablet', use: { browserName: 'chromium', viewport: { width: 768, height: 1024 } } },
    { name: 'mobile', use: { browserName: 'chromium', viewport: { width: 390, height: 844 } } }
  ],
  webServer: {
    command: `node --expose-gc "${path.resolve(__dirname, '../../src/app.js')}"`,
    port: 3102,
    reuseExistingServer: false,
    timeout: 30000,
    env: {
      NODE_ENV: 'test',
      PORT: '3102',
      HOST: '127.0.0.1',
      APP_NAME: 'StudyHub',
      APP_URL: 'http://studyhub.local:3102',
      PUBLIC_APP_URL: 'http://studyhub.local:3102',
      PORTAL_APP_URL: 'http://studyhub.app.local:3102',
      DB_PATH: process.env.DB_PATH || ':memory:',
      SESSION_SECRET: 'studyhub-isolated-auth-e2e-test-secret',
      ACCOUNT_REGISTRATION_ENABLED: 'false',
      TERMS_OF_SERVICE_PUBLISHED: 'false',
      PRIVACY_POLICY_PUBLISHED: 'false',
      TERMS_OF_SERVICE_VERSION: '',
      PRIVACY_POLICY_VERSION: '',
      GOOGLE_CLIENT_ID: '',
      GOOGLE_CLIENT_SECRET: '',
      GOOGLE_CALLBACK_URL: '',
      SMTP_HOST: '',
      SMTP_USER: '',
      SMTP_PASSWORD: '',
      SMTP_FROM: ''
    }
  }
});
