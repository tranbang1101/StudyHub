const DEFAULT_TIMEOUT_MS = 60000;

class AIProviderError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'AIProviderError';
    this.code = code;
  }
}

function getConfigurationStatus(config) {
  const status = {
    configured: false,
    provider: config?.aiProvider === 'openai-compatible' ? 'OpenAI-compatible' : null,
    model: config?.aiModel || null,
    issue: null
  };

  if (!config || config.aiProvider !== 'openai-compatible') {
    status.issue = 'unsupported_provider';
    return status;
  }
  if (!config.aiModel) {
    status.issue = 'missing_model';
    return status;
  }

  let endpoint;
  try {
    endpoint = new URL(config.aiBaseUrl);
  } catch {
    status.issue = 'invalid_endpoint';
    return status;
  }
  if (!['http:', 'https:'].includes(endpoint.protocol) || endpoint.username || endpoint.password || endpoint.search || endpoint.hash) {
    status.issue = 'invalid_endpoint';
    return status;
  }
  const isLoopback = ['localhost', '127.0.0.1', '[::1]'].includes(endpoint.hostname.toLowerCase());
  if (endpoint.protocol !== 'https:' && !isLoopback) {
    status.issue = 'insecure_endpoint';
    return status;
  }
  const hostname = endpoint.hostname.toLowerCase();
  if ((hostname === 'openrouter.ai' || hostname.endsWith('.openrouter.ai')) && !config.aiApiKey) {
    status.issue = 'missing_api_key';
    return status;
  }

  status.configured = true;
  return status;
}

function isConfigured(config) {
  return getConfigurationStatus(config).configured;
}

function getCompletionUrl(baseUrl) {
  const normalized = baseUrl.replace(/\/+$/, '');
  return /\/chat\/completions$/i.test(normalized) ? normalized : `${normalized}/chat/completions`;
}

function providerErrorForStatus(status) {
  if (status === 401 || status === 403) return new AIProviderError('invalid_credentials', 'AI provider authentication failed.');
  if (status === 404) return new AIProviderError('model_or_endpoint', 'AI model or endpoint was not found.');
  if (status === 429) return new AIProviderError('rate_limited', 'AI provider rate limit was reached.');
  if (status >= 500) return new AIProviderError('provider_unavailable', 'AI provider is temporarily unavailable.');
  return new AIProviderError('request_failed', 'AI provider rejected the request.');
}

async function completeChat(config, messages, options = {}) {
  const configuration = getConfigurationStatus(config);
  if (!configuration.configured) throw new AIProviderError(configuration.issue, 'AI provider configuration is incomplete.');

  const fetchImpl = options.fetch || globalThis.fetch;
  if (typeof fetchImpl !== 'function') throw new AIProviderError('provider_unavailable', 'HTTP client is unavailable.');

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
    if (!response.ok) throw providerErrorForStatus(response.status);

    let payload;
    try {
      payload = await response.json();
    } catch {
      throw new AIProviderError('invalid_response', 'AI provider returned an invalid response.');
    }
    const content = payload?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) {
      throw new AIProviderError('invalid_response', 'AI provider returned an invalid response.');
    }
    return content.trim();
  } catch (error) {
    if (error instanceof AIProviderError) throw error;
    if (error.name === 'AbortError') throw new AIProviderError('timeout', 'AI provider request timed out.');
    throw new AIProviderError('provider_unavailable', 'AI provider could not be reached.');
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = {
  AIProviderError,
  getConfigurationStatus,
  isConfigured,
  getCompletionUrl,
  completeChat
};
