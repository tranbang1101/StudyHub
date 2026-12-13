function listConversations(db, userId) {
  return db.prepare(`
    SELECT c.id, c.title, c.created_at, c.updated_at,
      (SELECT COUNT(*) FROM ai_messages m WHERE m.conversation_id = c.id) AS message_count
    FROM ai_conversations c
    WHERE c.user_id = ?
    ORDER BY c.updated_at DESC, c.id DESC
  `).all(userId);
}

function createConversation(db, userId, title = 'New conversation') {
  const safeTitle = typeof title === 'string' ? title.trim().slice(0, 120) : '';
  const result = db.prepare('INSERT INTO ai_conversations (user_id, title) VALUES (?, ?)')
    .run(userId, safeTitle || 'New conversation');
  return Number(result.lastInsertRowid);
}

function getConversation(db, userId, conversationId) {
  const conversation = db.prepare(`
    SELECT id, title, created_at, updated_at
    FROM ai_conversations WHERE id = ? AND user_id = ?
  `).get(conversationId, userId);
  if (!conversation) return null;
  conversation.messages = db.prepare(`
    SELECT id, role, content, created_at FROM ai_messages
    WHERE conversation_id = ? ORDER BY id
  `).all(conversation.id);
  return conversation;
}

function deleteConversation(db, userId, conversationId) {
  return db.prepare('DELETE FROM ai_conversations WHERE id = ? AND user_id = ?')
    .run(conversationId, userId).changes === 1;
}

function appendUserMessage(db, userId, conversationId, content) {
  const safeContent = typeof content === 'string' ? content.trim() : '';
  if (!safeContent || safeContent.length > 8000) return null;
  const conversation = db.prepare('SELECT id, title FROM ai_conversations WHERE id = ? AND user_id = ?')
    .get(conversationId, userId);
  if (!conversation) return null;
  const insert = db.prepare('INSERT INTO ai_messages (conversation_id, role, content) VALUES (?, \'user\', ?)');
  const update = db.prepare(`UPDATE ai_conversations SET
    title = CASE WHEN title = 'New conversation' THEN ? ELSE title END,
    updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?`);
  const result = db.transaction(() => {
    const message = insert.run(conversationId, safeContent);
    update.run(safeContent.slice(0, 72), conversationId, userId);
    return Number(message.lastInsertRowid);
  })();
  return result;
}

function appendAssistantMessage(db, userId, conversationId, content) {
  const safeContent = typeof content === 'string' ? content.trim() : '';
  if (!safeContent) return false;
  const result = db.prepare(`INSERT INTO ai_messages (conversation_id, role, content)
    SELECT ?, 'assistant', ? WHERE EXISTS (
      SELECT 1 FROM ai_conversations WHERE id = ? AND user_id = ?
    )`).run(conversationId, safeContent, conversationId, userId);
  if (result.changes) db.prepare('UPDATE ai_conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?').run(conversationId, userId);
  return result.changes === 1 ? Number(result.lastInsertRowid) : false;
}

function getProviderMessages(db, userId, conversationId) {
  const conversation = db.prepare('SELECT id FROM ai_conversations WHERE id = ? AND user_id = ?').get(conversationId, userId);
  if (!conversation) return null;
  return db.prepare(`SELECT role, content FROM ai_messages WHERE conversation_id = ?
    ORDER BY id DESC LIMIT 20`).all(conversationId).reverse();
}

function getRetryableProviderMessages(db, userId, conversationId, messageId) {
  const conversation = db.prepare('SELECT id FROM ai_conversations WHERE id = ? AND user_id = ?').get(conversationId, userId);
  if (!conversation) return null;
  const target = db.prepare('SELECT id, role FROM ai_messages WHERE id = ? AND conversation_id = ?').get(messageId, conversationId);
  const latest = db.prepare('SELECT id, role FROM ai_messages WHERE conversation_id = ? ORDER BY id DESC LIMIT 1').get(conversationId);
  if (!target || target.role !== 'user' || !latest || latest.id !== target.id) return null;
  return db.prepare(`SELECT role, content FROM ai_messages WHERE conversation_id = ? AND id <= ?
    ORDER BY id DESC LIMIT 20`).all(conversationId, messageId).reverse();
}

function getMessageForUser(db, userId, conversationId, messageId) {
  const conversation = db.prepare('SELECT id FROM ai_conversations WHERE id = ? AND user_id = ?').get(conversationId, userId);
  if (!conversation) return null;
  return db.prepare('SELECT id, role, content, created_at FROM ai_messages WHERE id = ? AND conversation_id = ?')
    .get(messageId, conversationId) || null;
}

module.exports = {
  listConversations,
  createConversation,
  getConversation,
  deleteConversation,
  appendUserMessage,
  appendAssistantMessage,
  getProviderMessages,
  getRetryableProviderMessages,
  getMessageForUser
};
