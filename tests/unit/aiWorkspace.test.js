import { afterEach, describe, expect, it, vi } from 'vitest';
import { initializeDatabase } from '../../src/database/migrator';
import * as workspace from '../../src/services/aiWorkspaceService';
import * as client from '../../src/services/openAiCompatibleClient';

describe('AI workspace privacy and OpenAI-compatible client', () => {
  let db;
  afterEach(() => { if (db?.open) db.close(); db = null; });

  function createUser(email) {
    const roleId = db.prepare("SELECT id FROM roles WHERE code = 'learner'").get().id;
    const tierId = db.prepare("SELECT id FROM subscription_tiers WHERE code = 'free'").get().id;
    return Number(db.prepare(`INSERT INTO users (email, password_hash, full_name, role_id, subscription_tier_id)
      VALUES (?, 'test-hash', 'AI Learner', ?, ?)`).run(email, roleId, tierId).lastInsertRowid);
  }

  it('keeps conversations and message history scoped to their owner', () => {
    db = initializeDatabase(':memory:').db;
    const owner = createUser('ai-owner@example.test');
    const other = createUser('ai-other@example.test');
    const id = workspace.createConversation(db, owner);
    const messageId = workspace.appendUserMessage(db, owner, id, 'Explain photosynthesis');
    expect(messageId).toBeTruthy();
    expect(workspace.getProviderMessages(db, other, id)).toBeNull();
    expect(workspace.getConversation(db, other, id)).toBeNull();
    expect(workspace.appendAssistantMessage(db, other, id, 'private reply')).toBe(false);
    expect(workspace.getProviderMessages(db, owner, id)).toEqual([{ role: 'user', content: 'Explain photosynthesis' }]);
    expect(workspace.getConversation(db, owner, id).title).toBe('Explain photosynthesis');
    const second = workspace.appendUserMessage(db, owner, id, 'A follow-up');
    expect(workspace.getRetryableProviderMessages(db, owner, id, messageId)).toBeNull();
    expect(workspace.getRetryableProviderMessages(db, owner, id, second)).toEqual([
      { role: 'user', content: 'Explain photosynthesis' },
      { role: 'user', content: 'A follow-up' }
    ]);
  });

  it('sends OpenAI-compatible chat completions and omits authorization without a key', async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ choices: [{ message: { content: 'A concise answer.' } }] }) });
    const config = { aiProvider: 'openai-compatible', aiBaseUrl: 'http://localhost:8080/v1/', aiModel: 'local-model', aiApiKey: '', aiTimeoutMs: 1000 };
    expect(client.isConfigured(config)).toBe(true);
    await expect(client.completeChat(config, [{ role: 'user', content: 'Hello' }], { fetch })).resolves.toBe('A concise answer.');
    expect(fetch).toHaveBeenCalledWith('http://localhost:8080/v1/chat/completions', expect.objectContaining({
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ model: 'local-model', messages: [{ role: 'user', content: 'Hello' }] })
    }));
  });

  it('does not expose provider response bodies or secrets in errors', async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: 'secret detail' }) });
    await expect(client.completeChat({ aiProvider: 'openai-compatible', aiBaseUrl: 'https://example.test/v1', aiModel: 'model', aiApiKey: 'secret', aiTimeoutMs: 1000 }, [], { fetch }))
      .rejects.toMatchObject({ code: 'request_failed' });
  });

  it('requires a key for OpenRouter and rejects unsafe remote endpoints', () => {
    const config = { aiProvider: 'openai-compatible', aiBaseUrl: 'https://openrouter.ai/api/v1', aiModel: 'openrouter/free', aiApiKey: '' };
    expect(client.getConfigurationStatus(config)).toMatchObject({ configured: false, issue: 'missing_api_key' });
    expect(client.getConfigurationStatus({ ...config, aiApiKey: 'set' }).configured).toBe(true);
    expect(client.getConfigurationStatus({ ...config, aiApiKey: 'set', aiBaseUrl: 'http://example.test/v1' }).issue).toBe('insecure_endpoint');
    expect(client.getConfigurationStatus({ ...config, aiApiKey: 'set', aiBaseUrl: 'https://user:pass@example.test/v1' }).issue).toBe('invalid_endpoint');
    expect(client.getConfigurationStatus({ ...config, aiApiKey: '', aiBaseUrl: 'http://localhost:8080/v1' }).configured).toBe(true);
  });

  it('maps provider failures to safe error codes without leaking response details', async () => {
    for (const [httpStatus, expectedCode] of [[401, 'invalid_credentials'], [404, 'model_or_endpoint'], [429, 'rate_limited'], [503, 'provider_unavailable']]) {
      const fetch = vi.fn().mockResolvedValue({ ok: false, status: httpStatus, json: async () => ({ error: 'private-secret-detail' }) });
      await expect(client.completeChat({ aiProvider: 'openai-compatible', aiBaseUrl: 'https://provider.example/v1', aiModel: 'model', aiApiKey: 'private-key', aiTimeoutMs: 1000 }, [], { fetch }))
        .rejects.toMatchObject({ code: expectedCode });
    }
  });

  it('uses a timeout and rejects malformed provider responses', async () => {
    const malformed = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ choices: [] }) });
    await expect(client.completeChat({ aiProvider: 'openai-compatible', aiBaseUrl: 'https://provider.example/v1', aiModel: 'model', aiApiKey: 'key', aiTimeoutMs: 1000 }, [], { fetch: malformed }))
      .rejects.toMatchObject({ code: 'invalid_response' });
    const timeout = vi.fn((url, options) => new Promise((resolve, reject) => options.signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })))));
    await expect(client.completeChat({ aiProvider: 'openai-compatible', aiBaseUrl: 'https://provider.example/v1', aiModel: 'model', aiApiKey: 'key', aiTimeoutMs: 5 }, [], { fetch: timeout }))
      .rejects.toMatchObject({ code: 'timeout' });
  });
});
