const express = require('express');
const router = express.Router();
const {
  getLeaderboard,
  getQuizLeaderboard,
  getMyStats
} = require('../controllers/leaderboardController');
const { protect } = require('../middleware/auth');

// All routes are protected
router.get('/', protect, getLeaderboard);
router.get('/quiz/:quizId', protect, getQuizLeaderboard);
router.get('/my-stats', protect, getMyStats);

module.exports = router;