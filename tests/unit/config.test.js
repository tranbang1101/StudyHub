import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { loadConfig, ROOT_DIR } from '../../src/config/env';

describe('Environment Configuration', () => {
  it('resolves relative DB_PATH against the project root', () => {
    const config = loadConfig({ DB_PATH: 'data/custom-test.db', PORT: '4100' });

    expect(config.port).toBe(4100);
    expect(config.dbPath).toBe(path.resolve(ROOT_DIR, 'data/custom-test.db'));
  });

  it('preserves :memory: for in-memory test databases', () => {
    const config = loadConfig({ DB_PATH: ':memory:', NODE_ENV: 'test' });

    expect(config.dbPath).toBe(':memory:');
    expect(config.isTest).toBe(true);
    expect(config.isProduction).toBe(false);
    expect(config.host).toBe('127.0.0.1');
  });

  it('allows the server bind address to be configured explicitly', () => {
    expect(loadConfig({ HOST: '0.0.0.0' }).host).toBe('0.0.0.0');
  });

  it('can require configured hostnames in persistent local and production modes', () => {
    expect(loadConfig({ HOST_ROUTING_STRICT: 'true' }).hostRoutingStrict).toBe(true);
    expect(loadConfig({ HOST_ROUTING_STRICT: 'false' }).hostRoutingStrict).toBe(false);
    expect(loadConfig({ NODE_ENV: 'production', SESSION_SECRET: 'x'.repeat(32), PUBLIC_APP_URL: 'https://site.example.test', PORTAL_APP_URL: 'https://app.example.test' }).hostRoutingStrict).toBe(true);
  });

  it('trusts only the loopback reverse proxy and enables secure cookies by explicit local configuration', () => {
    expect(loadConfig({ NODE_ENV: 'test', TRUST_PROXY: 'loopback', COOKIE_SECURE: 'true' }).trustProxy).toBe(false);
    expect(loadConfig({ NODE_ENV: 'test', TRUST_PROXY: 'loopback', COOKIE_SECURE: 'true' }).secureCookies).toBe(false);
    expect(loadConfig({ NODE_ENV: 'development', TRUST_PROXY: 'false', COOKIE_SECURE: 'false' }).trustProxy).toBe(false);
    expect(loadConfig({ NODE_ENV: 'development', TRUST_PROXY: 'false', COOKIE_SECURE: 'false' }).secureCookies).toBe(false);
    const config = loadConfig({ NODE_ENV: 'development', TRUST_PROXY: 'loopback', COOKIE_SECURE: 'true' });
    expect(config.trustProxy).toBe(true);
    expect(config.secureCookies).toBe(true);
    expect(loadConfig({
      NODE_ENV: 'production',
      SESSION_SECRET: 'x'.repeat(32),
      PUBLIC_APP_URL: 'https://website.example.test',
      PORTAL_APP_URL: 'https://portal.example.test'
    }).secureCookies).toBe(true);
  });

  it('loads distinct Website and Portal origins without hardcoding their deployment hostnames', () => {
    const config = loadConfig({
      PUBLIC_APP_URL: 'http://website.example.test/',
      PORTAL_APP_URL: 'http://portal.example.test/'
    });
    expect(config.publicAppUrl).toBe('http://website.example.test');
    expect(config.portalAppUrl).toBe('http://portal.example.test');
    expect(() => loadConfig({ PUBLIC_APP_URL: 'http://same.example.test', PORTAL_APP_URL: 'http://same.example.test' }))
      .toThrow('must use different origins');
  });

  it('loads optional OpenAI-compatible settings without inventing a provider model', () => {
    const config = loadConfig({ AI_PROVIDER: ' OpenAI-Compatible ', AI_BASE_URL: 'http://localhost:8080/v1', AI_MODEL: 'local-model', AI_API_KEY: '' });
    expect(config.aiProvider).toBe('openai-compatible');
    expect(config.aiBaseUrl).toBe('http://localhost:8080/v1');
    expect(config.aiModel).toBe('local-model');
    expect(config.aiApiKey).toBe('');
    expect(config.aiTimeoutMs).toBe(60000);
  });

  it('requires a production session secret with at least 32 characters', () => {
    expect(() => loadConfig({ NODE_ENV: 'production', SESSION_SECRET: '' })).toThrow('SESSION_SECRET must be at least 32 characters');
    expect(loadConfig({
      NODE_ENV: 'production', SESSION_SECRET: 'x'.repeat(32),
      PUBLIC_APP_URL: 'https://studyhub.vn', PORTAL_APP_URL: 'https://portal.studyhub.vn'
    }).sessionSecret).toBe('x'.repeat(32));
  });
});
