const DEFAULT_TIMEOUT_MS = 30000;

function isConfigured(config) {
  if (!config || config.aiProvider !== 'openai-compatible' || !config.aiModel) return false;
  try {
    const url = new URL(config.aiBaseUrl);
    return ['http:', 'https:'].includes(url.protocol) && Boolean(url.hostname);
  } catch {
    return false;
  }
}

function getCompletionUrl(baseUrl) {
  const normalized = baseUrl.replace(/\/+$/, '');
  return /\/chat\/completions$/i.test(normalized) ? normalized : `${normalized}/chat/completions`;
}

async function completeChat(config, messages, options = {}) {
  if (!isConfigured(config)) throw new Error('AI provider is not configured');
  const fetchImpl = options.fetch || globalThis.fetch;
  if (typeof fetchImpl !== 'function') throw new Error('HTTP client is unavailable');

  const controller = new AbortController();
  const timeoutMs = config.aiTimeoutMs || DEFAULT_TIMEOUT_MS;
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const headers = { 'content-type': 'application/json' };
    if (config.aiApiKey) headers.authorization = `Bearer ${config.aiApiKey}`;
    const response = await fetchImpl(getCompletionUrl(config.aiBaseUrl), {
      method: 'POST',
      headers,
      body: JSON.stringify({ model: config.aiModel, messages }),
      signal: controller.signal
    });
    if (!response.ok) throw new Error('AI provider request failed');
    const payload = await response.json();
    const content = payload?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) throw new Error('AI provider returned an invalid response');
    return content.trim();
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('AI provider request timed out');
    if (error.message === 'AI provider request failed' || error.message === 'AI provider returned an invalid response') throw error;
    throw new Error('AI provider could not be reached');
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = { isConfigured, getCompletionUrl, completeChat };
