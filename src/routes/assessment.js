const express=require('express');
const controller=require('../controllers/assessmentController');
const {verifyCsrfToken}=require('../middlewares/auth');
const router=express.Router();
router.get('/:slug',controller.renderAssessment);
router.post('/:slug',verifyCsrfToken,controller.submitAssessment);
router.get('/results/:attemptId',controller.renderResult);
router.post('/results/:attemptId/consult',verifyCsrfToken,controller.retryConsultation);
module.exports=router;
