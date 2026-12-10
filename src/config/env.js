const path = require('path');
const dotenv = require('dotenv');

const ROOT_DIR = path.resolve(__dirname, '../..');

/**
 * Load and normalize application configuration from environment variables.
 * Safe to invoke multiple times in tests with custom overrides.
 *
 * @param {Record<string, string | undefined>} [overrides]
 * @returns {object}
 */
function loadConfig(overrides = {}) {
  dotenv.config({ path: path.join(ROOT_DIR, '.env'), quiet: true });

  const env = { ...process.env, ...overrides };
  const rawDbPath = env.DB_PATH || 'data/studyhub.db';
  const dbPath =
    rawDbPath === ':memory:'
      ? ':memory:'
      : path.isAbsolute(rawDbPath)
        ? rawDbPath
        : path.resolve(ROOT_DIR, rawDbPath);

  const parsedPort = Number.parseInt(env.PORT || '3000', 10);
  const port = Number.isNaN(parsedPort) ? 3000 : parsedPort;

  const parsedMaxAge = Number.parseInt(env.SESSION_MAX_AGE_MS || '86400000', 10);
  const sessionMaxAgeMs = Number.isNaN(parsedMaxAge) ? 86400000 : parsedMaxAge;

  return {
    rootDir: ROOT_DIR,
    nodeEnv: env.NODE_ENV || 'development',
    isProduction: env.NODE_ENV === 'production',
    isTest: env.NODE_ENV === 'test',
    port,
    appName: env.APP_NAME || 'StudyHub',
    appUrl: env.APP_URL || `http://localhost:${port}`,
    sessionSecret: env.SESSION_SECRET || 'studyhub-dev-fallback-secret',
    sessionMaxAgeMs,
    dbPath,
    aiProvider: env.AI_PROVIDER || '',
    aiApiKey: env.AI_API_KEY || ''
  };
}

module.exports = {
  ROOT_DIR,
  loadConfig
};
