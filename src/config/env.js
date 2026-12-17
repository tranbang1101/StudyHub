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
  const sessionSecret = env.SESSION_SECRET || (env.NODE_ENV === 'production' ? '' : 'studyhub-dev-fallback-secret');
  if (env.NODE_ENV === 'production' && sessionSecret.length < 32) {
    throw new Error('SESSION_SECRET must be at least 32 characters in production.');
  }

  const publicAppUrl = normalizeBaseUrl(env.PUBLIC_APP_URL || env.APP_URL || `http://localhost:${port}`, 'PUBLIC_APP_URL', env.NODE_ENV === 'production');
  const portalAppUrl = normalizeBaseUrl(env.PORTAL_APP_URL || 'http://studyhub.app.local', 'PORTAL_APP_URL', env.NODE_ENV === 'production');
  if (new URL(publicAppUrl).origin === new URL(portalAppUrl).origin) {
    throw new Error('PUBLIC_APP_URL and PORTAL_APP_URL must use different origins.');
  }

  const googleClientId = String(env.GOOGLE_CLIENT_ID || '').trim();
  const googleClientSecret = String(env.GOOGLE_CLIENT_SECRET || '').trim();
  const googleCallbackUrl = String(env.GOOGLE_CALLBACK_URL || '').trim();
  const googleValuesConfigured = [googleClientId, googleClientSecret, googleCallbackUrl].filter(Boolean).length;
  if (googleValuesConfigured !== 0 && googleValuesConfigured !== 3) {
    throw new Error('GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and GOOGLE_CALLBACK_URL must be configured together.');
  }
  const normalizedGoogleCallbackUrl = googleCallbackUrl
    ? normalizeCallbackUrl(googleCallbackUrl, 'GOOGLE_CALLBACK_URL', env.NODE_ENV === 'production')
    : '';

  const registrationRequested = String(env.ACCOUNT_REGISTRATION_ENABLED || '').trim().toLowerCase() === 'true';
  const termsPublished = String(env.TERMS_OF_SERVICE_PUBLISHED || '').trim().toLowerCase() === 'true';
  const privacyPublished = String(env.PRIVACY_POLICY_PUBLISHED || '').trim().toLowerCase() === 'true';
  const termsVersion = String(env.TERMS_OF_SERVICE_VERSION || '').trim();
  const privacyVersion = String(env.PRIVACY_POLICY_VERSION || '').trim();
  if (registrationRequested && (!termsPublished || !privacyPublished || !termsVersion || !privacyVersion)) {
    throw new Error('Publish and version both legal pages before enabling account registration.');
  }

  const smtpHost = String(env.SMTP_HOST || '').trim();
  const smtpUser = String(env.SMTP_USER || '').trim();
  const smtpPassword = String(env.SMTP_PASSWORD || '');
  const smtpFrom = String(env.SMTP_FROM || '').trim();
  const smtpPort = Number.parseInt(env.SMTP_PORT || '587', 10);
  if (smtpHost && !smtpFrom) throw new Error('SMTP_FROM is required when SMTP_HOST is configured.');
  if ((smtpUser && !smtpPassword) || (!smtpUser && smtpPassword)) {
    throw new Error('SMTP_USER and SMTP_PASSWORD must be configured together.');
  }
  if (smtpHost && (!Number.isInteger(smtpPort) || smtpPort < 1 || smtpPort > 65535)) {
    throw new Error('SMTP_PORT must be an integer between 1 and 65535.');
  }
  if (!smtpHost && (smtpUser || smtpPassword || smtpFrom)) {
    throw new Error('SMTP_HOST is required when SMTP credentials or sender are configured.');
  }
  const smtpSecureValue = String(env.SMTP_SECURE || '').trim().toLowerCase();
  if (smtpSecureValue && !['true', 'false'].includes(smtpSecureValue)) {
    throw new Error('SMTP_SECURE must be true or false.');
  }

  return {
    rootDir: ROOT_DIR,
    nodeEnv: env.NODE_ENV || 'development',
    isProduction: env.NODE_ENV === 'production',
    isTest: env.NODE_ENV === 'test',
    hostRoutingStrict: env.NODE_ENV === 'production' || String(env.HOST_ROUTING_STRICT || '').toLowerCase() === 'true',
    trustProxy: env.NODE_ENV !== 'test' && String(env.TRUST_PROXY || '').trim().toLowerCase() === 'loopback',
    secureCookies: env.NODE_ENV === 'production' || (env.NODE_ENV !== 'test' && String(env.COOKIE_SECURE || '').trim().toLowerCase() === 'true'),
    port,
    host: (env.HOST || '127.0.0.1').trim(),
    appName: env.APP_NAME || 'StudyHub',
    appUrl: publicAppUrl,
    publicAppUrl,
    portalAppUrl,
    sessionSecret,
    sessionMaxAgeMs,
    dbPath,
    accountRegistrationEnabled: registrationRequested,
    termsOfServicePublished: termsPublished,
    privacyPolicyPublished: privacyPublished,
    termsOfServiceVersion: termsVersion,
    privacyPolicyVersion: privacyVersion,
    googleClientId,
    googleClientSecret,
    googleCallbackUrl: normalizedGoogleCallbackUrl,
    googleOAuthEnabled: googleValuesConfigured === 3,
    smtpHost,
    smtpPort,
    smtpSecure: smtpSecureValue
      ? smtpSecureValue === 'true'
      : smtpPort === 465,
    smtpUser,
    smtpPassword,
    smtpFrom,
    aiProvider: (env.AI_PROVIDER || '').trim().toLowerCase(),
    aiBaseUrl: (env.AI_BASE_URL || '').trim(),
    aiModel: (env.AI_MODEL || '').trim(),
    aiApiKey: (env.AI_API_KEY || '').trim(),
    aiTimeoutMs: Math.min(120000, Math.max(1000, Number.parseInt(env.AI_TIMEOUT_MS || '60000', 10) || 60000))
  };
}

function normalizeCallbackUrl(value, key, isProduction) {
  let url;
  try {
    url = new URL(String(value).trim());
  } catch {
    throw new Error(`${key} must be a valid absolute http(s) URL.`);
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash || url.pathname === '/') {
    throw new Error(`${key} must be an http(s) callback URL without credentials, query or fragment.`);
  }
  if (isProduction && url.protocol !== 'https:') throw new Error(`${key} must use HTTPS in production.`);
  return url.toString();
}

function normalizeBaseUrl(value, key, isProduction) {
  let url;
  try {
    url = new URL(String(value).trim());
  } catch {
    throw new Error(`${key} must be a valid absolute http(s) URL.`);
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error(`${key} must be an http(s) origin without credentials, path, query or fragment.`);
  }
  if (isProduction && url.protocol !== 'https:') throw new Error(`${key} must use HTTPS in production.`);
  return url.origin;
}

module.exports = {
  ROOT_DIR,
  loadConfig
};
