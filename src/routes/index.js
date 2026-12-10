const express = require('express');
const healthController = require('../controllers/healthController');
const designSystemController = require('../controllers/designSystemController');

const router = express.Router();

router.get('/', healthController.renderHome);
router.get('/design-system', designSystemController.renderDesignSystem);
router.get('/health', healthController.getHealth);
router.get('/api/health', healthController.getHealth);

module.exports = router;
