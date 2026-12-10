const express = require('express');
const healthController = require('../controllers/healthController');
const publicWebsiteController = require('../controllers/publicWebsiteController');
const designSystemController = require('../controllers/designSystemController');

const router = express.Router();

router.get('/', publicWebsiteController.renderHome);
router.get('/about', publicWebsiteController.renderAbout);
router.get('/ai', publicWebsiteController.renderAi);
router.get('/design-system', designSystemController.renderDesignSystem);
router.get('/health', healthController.getHealth);
router.get('/api/health', healthController.getHealth);

module.exports = router;
