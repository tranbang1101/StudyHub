const workspace = require('../services/aiWorkspaceService');
const aiClient = require('../services/openAiCompatibleClient');

function parseId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function renderWorkspace(req, res, next) {
  try {
    res.render('ai/workspace', {
      title: 'StudyHub AI Workspace',
      conversations: workspace.listConversations(req.app.locals.db, req.currentUser.id),
      conversation: null,
      aiAvailable: aiClient.isConfigured(req.app.locals.config),
      sendError: req.query.error === 'provider'
        ? 'The AI provider could not complete this request. Your message is saved; you can try again.'
        : (req.query.error === 'invalid' ? 'Enter a message of 1 to 8,000 characters.' : '')
    });
  } catch (error) { next(error); }
}

function renderConversation(req, res, next) {
  const conversationId = parseId(req.params.conversationId);
  if (!conversationId) return res.sendStatus(404);
  try {
    const conversation = workspace.getConversation(req.app.locals.db, req.currentUser.id, conversationId);
    if (!conversation) return res.sendStatus(404);
    return res.render('ai/workspace', {
      title: `${conversation.title} - StudyHub AI`,
      conversations: workspace.listConversations(req.app.locals.db, req.currentUser.id),
      conversation,
      aiAvailable: aiClient.isConfigured(req.app.locals.config),
      sendError: req.query.error === 'provider'
        ? 'The AI provider could not complete this request. Your message is saved; you can try again.'
        : (req.query.error === 'invalid' ? 'Enter a message of 1 to 8,000 characters.' : '')
    });
  } catch (error) { return next(error); }
}

async function sendMessage(req, res, next) {
  const conversationId = parseId(req.params.conversationId);
  if (!conversationId) return res.sendStatus(404);
  const db = req.app.locals.db;
  const config = req.app.locals.config;
  if (!aiClient.isConfigured(config)) return res.redirect(`/ai/workspace/conversations/${conversationId}`);
  const prompt = typeof req.body.content === 'string' ? req.body.content.trim() : '';
  if (!prompt || prompt.length > 8000) return res.redirect(`/ai/workspace/conversations/${conversationId}?error=invalid`);

  try {
    const userId = req.currentUser.id;
    const messageId = workspace.appendUserMessage(db, userId, conversationId, prompt);
    if (!messageId) return res.sendStatus(404);
    const messages = workspace.getProviderMessages(db, userId, conversationId);
    const reply = await aiClient.completeChat(config, messages);
    workspace.appendAssistantMessage(db, userId, conversationId, reply);
    return res.redirect(`/ai/workspace/conversations/${conversationId}`);
  } catch (error) {
    return res.redirect(`/ai/workspace/conversations/${conversationId}?error=provider`);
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

module.exports = { renderWorkspace, renderConversation, createConversation, deleteConversation, sendMessage };
