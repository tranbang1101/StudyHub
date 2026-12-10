const express = require('express');
const healthController = require('../controllers/healthController');

const router = express.Router();

router.get('/', healthController.renderHome);
router.get('/health', healthController.getHealth);
router.get('/api/health', healthController.getHealth);

module.exports = router;
