const express = require('express');
const router = express.Router();
const {
  getQuizzes,
  getQuiz,
  submitQuiz,
  getQuizResult,
  createQuiz,
  updateQuiz,
  deleteQuiz,
  getQuizLeaderboard
} = require('../controllers/quizController');
const { protect, authorize } = require('../middleware/auth');

// Public routes (protected by authentication)
router.get('/', protect, getQuizzes);
router.get('/:id', protect, getQuiz);
router.post('/:id/submit', protect, submitQuiz);
router.get('/:id/result', protect, getQuizResult);
router.get('/:id/leaderboard', protect, getQuizLeaderboard);

// Admin routes
router.post('/', protect, authorize('admin'), createQuiz);
router.put('/:id', protect, authorize('admin'), updateQuiz);
router.delete('/:id', protect, authorize('admin'), deleteQuiz);

module.exports = router;