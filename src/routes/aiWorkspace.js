const express = require('express');
const controller = require('../controllers/aiWorkspaceController');
const { requireAuth, requireRole, verifyCsrfToken } = require('../middlewares/auth');

const router = express.Router();
router.use(requireAuth);
router.get('/', controller.renderWorkspace);
router.get('/status', controller.getStatus);
router.post('/connection-test', requireRole('admin'), verifyCsrfToken, controller.testConnection);
router.post('/conversations', verifyCsrfToken, controller.createConversation);
router.get('/conversations/:conversationId', controller.renderConversation);
router.post('/conversations/:conversationId/messages', verifyCsrfToken, controller.sendMessage);
router.post('/conversations/:conversationId/retry', verifyCsrfToken, controller.retryMessage);
router.post('/conversations/:conversationId/delete', verifyCsrfToken, controller.deleteConversation);

module.exports = router;
