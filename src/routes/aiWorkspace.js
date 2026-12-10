const express = require('express');
const controller = require('../controllers/aiWorkspaceController');
const { requireAuth, verifyCsrfToken } = require('../middlewares/auth');

const router = express.Router();
router.use(requireAuth);
router.get('/', controller.renderWorkspace);
router.post('/conversations', verifyCsrfToken, controller.createConversation);
router.get('/conversations/:conversationId', controller.renderConversation);
router.post('/conversations/:conversationId/messages', verifyCsrfToken, controller.sendMessage);
router.post('/conversations/:conversationId/delete', verifyCsrfToken, controller.deleteConversation);

module.exports = router;
