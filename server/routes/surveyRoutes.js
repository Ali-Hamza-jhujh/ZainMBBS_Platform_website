const express = require('express');
const router = express.Router();
const {
  submitSurvey,
  checkSurveyEligibility,
  getAllSurveys,
  getSurveyStats
} = require('../controllers/surveyController');
const { protect, authorize } = require('../middleware/auth');

// Student routes
router.post('/submit', protect, submitSurvey);
router.get('/check', protect, checkSurveyEligibility);

// Admin routes
router.get('/all', protect, authorize('admin'), getAllSurveys);
router.get('/stats', protect, authorize('admin'), getSurveyStats);

module.exports = router;