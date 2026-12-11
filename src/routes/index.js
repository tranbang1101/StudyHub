const express = require('express');
const healthController = require('../controllers/healthController');
const publicWebsiteController = require('../controllers/publicWebsiteController');
const courseDiscoveryController = require('../controllers/courseDiscoveryController');
const authController = require('../controllers/authController');
const { requireAuth, verifyCsrfToken } = require('../middlewares/auth');
const designSystemController = require('../controllers/designSystemController');
const learnerRoutes = require('./learner');
const lecturerRoutes = require('./lecturer');
const adminRoutes = require('./admin');
const aiWorkspaceRoutes = require('./aiWorkspace');

const router = express.Router();

router.get('/', publicWebsiteController.renderHome);
router.get('/about', publicWebsiteController.renderAbout);
router.get('/courses', courseDiscoveryController.renderDiscovery);
router.get('/ai', publicWebsiteController.renderAi);
router.get('/register', authController.showRegister);
router.post('/register', verifyCsrfToken, authController.asyncRegister);
router.get('/login', authController.showLogin);
router.post('/login', verifyCsrfToken, authController.asyncLogin);
router.post('/logout', verifyCsrfToken, requireAuth, authController.logout);
router.get('/profile', requireAuth, authController.showProfile);
router.post('/profile', verifyCsrfToken, requireAuth, authController.updateProfile);
router.get('/design-system', designSystemController.renderDesignSystem);
router.get('/health', healthController.getHealth);
router.get('/api/health', healthController.getHealth);
router.use('/portal', learnerRoutes);
router.use('/lecturer', lecturerRoutes);
router.use('/admin', adminRoutes);
router.use('/ai/workspace', aiWorkspaceRoutes);

module.exports = router;
