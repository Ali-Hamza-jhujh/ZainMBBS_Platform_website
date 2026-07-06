const QuizResult = require('../models/QuizResult');
const User = require('../models/User');
const Quiz = require('../models/Quiz');
const { getQuizLiveStatus, canAccessQuiz } = require('../utils/contentAccess');

// @desc    Get general leaderboard
// @route   GET /api/leaderboard
// @access  Private
exports.getLeaderboard = async (req, res) => {
  try {
    const { category, subject, year, quizId } = req.query;

    // Build user query based on category
    let userQuery = {};
    if (category === 'mdcat') {
      userQuery.role = 'mdcat';
    } else if (category === 'mbbs') {
      userQuery.role = 'mbbs';
      if (year) {
        userQuery.mbbsYear = parseInt(year);
      }
    }

    // Get all users matching the criteria
    const users = await User.find(userQuery).select('name email role mbbsYear');
    const userIds = users.map(u => u._id);

    // Build quiz result query
    let resultQuery = { userId: { $in: userIds } };
    
    if (quizId) {
      resultQuery.quizId = quizId;
    }

    // Get all quiz results for these users
    const results = await QuizResult.find(resultQuery)
      .populate('userId', 'name email role mbbsYear')
      .populate('quizId', 'title subject category mbbsYear');

    // Filter by subject if provided
    let filteredResults = results;
    if (subject) {
      filteredResults = results.filter(r => r.quizId.subject === subject);
    }

    // Calculate average scores per user
    const userStats = {};
    
    filteredResults.forEach(result => {
      const userId = result.userId._id.toString();
      
      if (!userStats[userId]) {
        userStats[userId] = {
          user: result.userId,
          totalScore: 0,
          quizzesTaken: 0,
          avgScore: 0
        };
      }
      
      userStats[userId].totalScore += result.score;
      userStats[userId].quizzesTaken += 1;
    });

    // Calculate averages and create leaderboard array
    const leaderboard = Object.values(userStats).map(stat => {
      stat.avgScore = Math.round(stat.totalScore / stat.quizzesTaken);
      return stat;
    });

    // Sort by average score (descending) and quizzes taken (descending)
    leaderboard.sort((a, b) => {
      if (b.avgScore !== a.avgScore) {
        return b.avgScore - a.avgScore;
      }
      return b.quizzesTaken - a.quizzesTaken;
    });

    // Add rank
    leaderboard.forEach((entry, index) => {
      entry.rank = index + 1;
    });

    res.status(200).json({
      success: true,
      count: leaderboard.length,
      leaderboard
    });
  } catch (error) {
    console.error('Get leaderboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching leaderboard',
      error: error.message
    });
  }
};

// @desc    Get quiz-specific leaderboard
// @route   GET /api/leaderboard/quiz/:quizId
// @access  Private
exports.getQuizLeaderboard = async (req, res) => {
  try {
    const { quizId } = req.params;

    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    if (req.user.role !== 'admin' && !canAccessQuiz(req.user, quiz)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have access to this quiz leaderboard'
      });
    }

    const { status, start, end } = getQuizLiveStatus(quiz);

    let eligibleQuery = {};
    if (quiz.category === 'mdcat') {
      eligibleQuery = { role: 'mdcat' };
    } else {
      eligibleQuery = { role: 'mbbs', mbbsYear: quiz.mbbsYear };
    }

    const eligibleCount = await User.countDocuments(eligibleQuery);

    const results = await QuizResult.find({ quizId })
      .populate('userId', 'name email role mbbsYear')
      .sort({ score: -1, submittedAt: 1 });

    const filteredResults = results.filter((result) => {
      if (!result.userId) return false;
      if (quiz.category === 'mdcat') return result.userId.role === 'mdcat';
      return result.userId.role === 'mbbs' && result.userId.mbbsYear === quiz.mbbsYear;
    });

    const submissionCount = filteredResults.length;
    const submissionRate = eligibleCount > 0 ? submissionCount / eligibleCount : 0;
    const canViewLeaderboard = status === 'closed';

    if (req.user.role !== 'admin' && !canViewLeaderboard) {
      const message =
        status === 'upcoming'
          ? 'This quiz has not started yet. The leaderboard will be available after the quiz window closes.'
          : 'The leaderboard will be available when the quiz window closes.';

      return res.status(403).json({
        success: false,
        message,
        quizStatus: status,
        submissionCount,
        eligibleCount,
        submissionRate: Math.round(submissionRate * 100),
        canViewLeaderboard: false,
        windowStart: start,
        windowEnd: end
      });
    }

    const leaderboard = filteredResults.map((result, index) => ({
      rank: index + 1,
      user: result.userId,
      score: result.score,
      correctAnswers: result.correctAnswers,
      wrongAnswers: result.wrongAnswers,
      submittedAt: result.submittedAt,
      isPassed: result.isPassed
    }));

    res.status(200).json({
      success: true,
      count: leaderboard.length,
      quiz: {
        _id: quiz._id,
        title: quiz.title,
        subject: quiz.subject,
        category: quiz.category,
        mbbsYear: quiz.mbbsYear,
        quizStatus: status,
        windowStart: start,
        windowEnd: end
      },
      submissionCount,
      eligibleCount,
      submissionRate: Math.round(submissionRate * 100),
      canViewLeaderboard: true,
      leaderboard
    });
  } catch (error) {
    console.error('Get quiz leaderboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching quiz leaderboard',
      error: error.message
    });
  }
};

// @desc    Get user's rank and stats
// @route   GET /api/leaderboard/my-stats
// @access  Private
exports.getMyStats = async (req, res) => {
  try {
    const userId = req.user.id;
    const { category, subject } = req.query;

    // Get all quiz results for this user
    let resultQuery = { userId };
    const results = await QuizResult.find(resultQuery)
      .populate('quizId', 'title subject category mbbsYear');

    const resultsList = Array.isArray(results) ? results : results ? [results] : [];

    // Filter by category and subject if provided
    let filteredResults = resultsList;
    if (category) {
      filteredResults = filteredResults.filter((r) => r.quizId?.category === category);
    }
    if (subject) {
      filteredResults = filteredResults.filter((r) => r.quizId?.subject === subject);
    }

    if (filteredResults.length === 0) {
      return res.status(200).json({
        success: true,
        stats: {
          quizzesTaken: 0,
          avgScore: 0,
          rank: null,
          totalCorrect: 0,
          totalWrong: 0
        }
      });
    }

    // Calculate stats
    const totalScore = filteredResults.reduce((sum, r) => sum + r.score, 0);
    const avgScore = Math.round(totalScore / filteredResults.length);
    const totalCorrect = filteredResults.reduce((sum, r) => sum + r.correctAnswers, 0);
    const totalWrong = filteredResults.reduce((sum, r) => sum + r.wrongAnswers, 0);

    // Calculate rank (get all users in same category)
    let userQuery = { role: req.user.role };
    if (req.user.role === 'mbbs') {
      userQuery.mbbsYear = req.user.mbbsYear;
    }

    const allUsers = await User.find(userQuery).select('_id');
    const usersList = Array.isArray(allUsers) ? allUsers : allUsers ? [allUsers] : [];
    const allUserIds = usersList.map((u) => u._id);

    // Get all results for these users
    const allResults = await QuizResult.find({ userId: { $in: allUserIds } })
      .populate('quizId', 'subject category');

    const allResultsList = Array.isArray(allResults) ? allResults : allResults ? [allResults] : [];

    // Filter by subject if provided
    let allFilteredResults = allResultsList;
    if (subject) {
      allFilteredResults = allResultsList.filter((r) => r.quizId?.subject === subject);
    }

    // Calculate average scores for all users
    const userScores = {};
    allFilteredResults.forEach(result => {
      const uid = result.userId.toString();
      if (!userScores[uid]) {
        userScores[uid] = { total: 0, count: 0 };
      }
      userScores[uid].total += result.score;
      userScores[uid].count += 1;
    });

    const averages = Object.entries(userScores).map(([uid, data]) => ({
      userId: uid,
      avgScore: data.total / data.count
    }));

    averages.sort((a, b) => b.avgScore - a.avgScore);
    const myRank = averages.findIndex(u => u.userId === userId.toString()) + 1;

    res.status(200).json({
      success: true,
      stats: {
        quizzesTaken: filteredResults.length,
        avgScore,
        rank: myRank || null,
        totalCorrect,
        totalWrong,
        recentQuizzes: filteredResults.slice(-5).reverse()
      }
    });
  } catch (error) {
    console.error('Get my stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching stats',
      error: error.message
    });
  }
};