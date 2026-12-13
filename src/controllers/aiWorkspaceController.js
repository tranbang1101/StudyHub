const workspace = require('../services/aiWorkspaceService');
const aiClient = require('../services/openAiCompatibleClient');
const rateLimiter = require('../services/aiRateLimiter');

const CONFIG_MESSAGES = {
  unsupported_provider: 'Provider chưa được hỗ trợ. Hãy dùng AI_PROVIDER=openai-compatible.',
  missing_model: 'Chưa cấu hình AI_MODEL.',
  invalid_endpoint: 'AI_BASE_URL không hợp lệ.',
  insecure_endpoint: 'Endpoint bên ngoài cần dùng HTTPS.',
  missing_api_key: 'OpenRouter cần API key. Hãy cấu hình AI_API_KEY trong file .env.'
};
const PROVIDER_MESSAGES = {
  invalid_message: 'Tin nhắn phải có nội dung và không vượt quá 8.000 ký tự.',
  invalid_credentials: 'API key không hợp lệ hoặc không có quyền sử dụng model. Hãy kiểm tra AI_API_KEY.',
  model_or_endpoint: 'Không tìm thấy model hoặc endpoint. Hãy kiểm tra AI_BASE_URL và AI_MODEL.',
  rate_limited: 'Provider đang giới hạn lượt gọi. Chờ một chút rồi thử lại.',
  provider_unavailable: 'AI provider tạm thời không phản hồi. Hãy thử lại sau.',
  timeout: 'AI phản hồi quá lâu. Hãy thử lại.',
  invalid_response: 'AI provider trả về dữ liệu không hợp lệ.',
  request_failed: 'Provider từ chối yêu cầu. Hãy kiểm tra cấu hình rồi thử lại.'
};

function parseId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function getErrorMessage(code) {
  return CONFIG_MESSAGES[code] || PROVIDER_MESSAGES[code] || 'Không thể hoàn tất yêu cầu AI. Hãy thử lại.';
}

function getErrorStatus(code) {
  if (code === 'invalid_message') return 400;
  if (code === 'rate_limited') return 429;
  if (['missing_api_key', 'missing_model', 'invalid_endpoint', 'insecure_endpoint', 'unsupported_provider'].includes(code)) return 503;
  return 502;
}

function wantsJson(req) {
  return (req.get('accept') || '').includes('application/json');
}

function renderOptions(req, conversation) {
  const configStatus = aiClient.getConfigurationStatus(req.app.locals.config);
  const errorCode = typeof req.query.error === 'string' ? req.query.error : '';
  const retryMessageId = parseId(req.query.retryMessageId);
  return {
    title: conversation ? `${conversation.title} - StudyHub AI` : 'StudyHub AI Workspace',
    conversations: workspace.listConversations(req.app.locals.db, req.currentUser.id),
    conversation,
    configStatus,
    aiAvailable: configStatus.configured,
    sendError: errorCode ? getErrorMessage(errorCode) : '',
    retryMessageId
  };
}

function renderWorkspace(req, res, next) {
  try {
    res.render('ai/workspace', renderOptions(req, null));
  } catch (error) { next(error); }
}

function renderConversation(req, res, next) {
  const conversationId = parseId(req.params.conversationId);
  if (!conversationId) return res.sendStatus(404);
  try {
    const conversation = workspace.getConversation(req.app.locals.db, req.currentUser.id, conversationId);
    if (!conversation) return res.sendStatus(404);
    return res.render('ai/workspace', renderOptions(req, conversation));
  } catch (error) { return next(error); }
}

function sendError(req, res, conversationId, code, retryMessageId = null, userMessage = null) {
  if (wantsJson(req)) {
    return res.status(getErrorStatus(code)).json({
      ok: false,
      error: { code, message: getErrorMessage(code) },
      retryMessageId,
      userMessage
    });
  }
  const query = new URLSearchParams({ error: code });
  if (retryMessageId) query.set('retryMessageId', String(retryMessageId));
  return res.redirect(`/ai/workspace/conversations/${conversationId}?${query.toString()}`);
}

function checkRateLimit(req, res, conversationId) {
  const result = rateLimiter.consume(req.currentUser.id);
  if (result.allowed) return null;
  if (wantsJson(req)) {
    res.set('Retry-After', String(Math.ceil(result.retryAfterMs / 1000)));
  }
  return sendError(req, res, conversationId, 'rate_limited');
}

function validateConfigured(req, res, conversationId) {
  const configStatus = aiClient.getConfigurationStatus(req.app.locals.config);
  if (configStatus.configured) return null;
  return sendError(req, res, conversationId, configStatus.issue || 'invalid_endpoint');
}

async function completeAndRespond(req, res, conversationId, messages, userMessage) {
  const retryMessageId = userMessage.id;
  try {
    const reply = await aiClient.completeChat(req.app.locals.config, messages);
    const assistantMessageId = workspace.appendAssistantMessage(
      req.app.locals.db, req.currentUser.id, conversationId, reply
    );
    if (!assistantMessageId) return res.sendStatus(404);
    if (wantsJson(req)) {
      const assistantMessage = workspace.getMessageForUser(
        req.app.locals.db, req.currentUser.id, conversationId, assistantMessageId
      );
      return res.json({ ok: true, userMessage, assistantMessage });
    }
    return res.redirect(`/ai/workspace/conversations/${conversationId}`);
  } catch (error) {
    const code = error instanceof aiClient.AIProviderError ? error.code : 'provider_unavailable';
    return sendError(req, res, conversationId, code, retryMessageId, userMessage);
  }
}

async function sendMessage(req, res, next) {
  const conversationId = parseId(req.params.conversationId);
  if (!conversationId) return res.sendStatus(404);
  const prompt = typeof req.body.content === 'string' ? req.body.content.trim() : '';
  if (!prompt || prompt.length > 8000) return sendError(req, res, conversationId, 'invalid_message');
  const configError = validateConfigured(req, res, conversationId);
  if (configError) return configError;
  const limited = checkRateLimit(req, res, conversationId);
  if (limited) return limited;

  try {
    const userId = req.currentUser.id;
    const messageId = workspace.appendUserMessage(req.app.locals.db, userId, conversationId, prompt);
    if (!messageId) return res.sendStatus(404);
    const userMessage = workspace.getMessageForUser(req.app.locals.db, userId, conversationId, messageId);
    const messages = workspace.getProviderMessages(req.app.locals.db, userId, conversationId);
    if (!userMessage || !messages) return res.sendStatus(404);
    return await completeAndRespond(req, res, conversationId, messages, userMessage);
  } catch (error) { return next(error); }
}

async function retryMessage(req, res, next) {
  const conversationId = parseId(req.params.conversationId);
  const messageId = parseId(req.body.messageId);
  if (!conversationId || !messageId) return res.sendStatus(404);
  const configError = validateConfigured(req, res, conversationId);
  if (configError) return configError;
  const limited = checkRateLimit(req, res, conversationId);
  if (limited) return limited;

  try {
    const userId = req.currentUser.id;
    const messages = workspace.getRetryableProviderMessages(req.app.locals.db, userId, conversationId, messageId);
    if (!messages) return res.sendStatus(404);
    const userMessage = workspace.getMessageForUser(req.app.locals.db, userId, conversationId, messageId);
    return await completeAndRespond(req, res, conversationId, messages, userMessage);
  } catch (error) { return next(error); }
}

function getStatus(req, res) {
  const status = aiClient.getConfigurationStatus(req.app.locals.config);
  return res.json({
    configured: status.configured,
    provider: status.provider,
    model: status.model,
    connectionStatus: status.configured ? 'not_tested' : 'not_configured',
    issue: status.issue
  });
}

async function testConnection(req, res) {
  const status = aiClient.getConfigurationStatus(req.app.locals.config);
  if (!status.configured) {
    return res.status(503).json({ ok: false, ...status, message: getErrorMessage(status.issue) });
  }
  const limited = rateLimiter.consume(req.currentUser.id);
  if (!limited.allowed) {
    return res.status(429).json({ ok: false, connectionStatus: 'rate_limited', message: getErrorMessage('rate_limited') });
  }
  try {
    await aiClient.completeChat(req.app.locals.config, [{ role: 'user', content: 'Reply with OK.' }]);
    return res.json({ ok: true, configured: true, provider: status.provider, model: status.model, connectionStatus: 'connected' });
  } catch (error) {
    const code = error instanceof aiClient.AIProviderError ? error.code : 'provider_unavailable';
    return res.status(getErrorStatus(code)).json({ ok: false, configured: true, provider: status.provider, model: status.model, connectionStatus: code, message: getErrorMessage(code) });
  }
}

function createConversation(req, res, next) {
  try {
    const conversationId = workspace.createConversation(req.app.locals.db, req.currentUser.id, req.body.title);
    return res.redirect(`/ai/workspace/conversations/${conversationId}`);
  } catch (error) { return next(error); }
}

function deleteConversation(req, res, next) {
  const conversationId = parseId(req.params.conversationId);
  if (!conversationId) return res.sendStatus(404);
  try {
    workspace.deleteConversation(req.app.locals.db, req.currentUser.id, conversationId);
    return res.redirect('/ai/workspace');
  } catch (error) { return next(error); }
}

module.exports = {
  renderWorkspace,
  renderConversation,
  createConversation,
  deleteConversation,
  sendMessage,
  retryMessage,
  getStatus,
  testConnection,
  getErrorMessage
};
