const Quiz = require('../models/Quiz');
const QuizResult = require('../models/QuizResult');
const User = require('../models/User');

// @desc    Get all quizzes with filters
// @route   GET /api/quizzes
// @access  Private
exports.getQuizzes = async (req, res) => {
  try {
    const { category, subject, mbbsYear, upcoming, page = 1, limit = 20 } = req.query;

    let query = { isActive: true };

    if (category) {
      query.category = category;
    }

    if (subject) {
      query.subject = subject;
    }

    if (mbbsYear) {
      query.mbbsYear = parseInt(mbbsYear);
    }

    if (upcoming === 'true') {
      query.scheduledDate = { $gte: new Date() };
    }

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Quiz.countDocuments(query);

    const quizzes = await Quiz.find(query)
      .select('-questions.correctAnswerIndex -questions.explanation')
      .populate('createdBy', 'name email')
      .sort({ scheduledDate: 1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    res.status(200).json({
      success: true,
      count: quizzes.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      quizzes
    });
  } catch (error) {
    console.error('Get quizzes error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching quizzes',
      error: error.message
    });
  }
};

// @desc    Get single quiz
// @route   GET /api/quizzes/:id
// @access  Private
exports.getQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id)
      .select('-questions.correctAnswerIndex -questions.explanation')
      .populate('createdBy', 'name email');

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    // Check if user already attempted this quiz
    const existingResult = await QuizResult.findOne({
      userId: req.user.id,
      quizId: quiz._id
    });

    res.status(200).json({
      success: true,
      quiz,
      attempted: !!existingResult
    });
  } catch (error) {
    console.error('Get quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching quiz',
      error: error.message
    });
  }
};

// @desc    Submit quiz answers
// @route   POST /api/quizzes/:id/submit
// @access  Private
exports.submitQuiz = async (req, res) => {
  try {
    const { answers, totalTimeTaken } = req.body;

    if (!answers || !Array.isArray(answers)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide answers array'
      });
    }

    const quiz = await Quiz.findById(req.params.id);

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    // Check if user already submitted
    const existingResult = await QuizResult.findOne({
      userId: req.user.id,
      quizId: quiz._id
    });

    if (existingResult) {
      return res.status(400).json({
        success: false,
        message: 'You have already submitted this quiz'
      });
    }

    // Calculate results
    let correctAnswers = 0;
    let wrongAnswers = 0;
    let unanswered = 0;
    const processedAnswers = [];

    quiz.questions.forEach((question, index) => {
      const userAnswer = answers[index];
      const isCorrect = userAnswer?.selectedOptionIndex === question.correctAnswerIndex;
      
      if (userAnswer?.selectedOptionIndex === undefined || userAnswer?.selectedOptionIndex === -1) {
        unanswered++;
      } else if (isCorrect) {
        correctAnswers++;
      } else {
        wrongAnswers++;
      }

      processedAnswers.push({
        questionId: question._id,
        selectedOptionIndex: userAnswer?.selectedOptionIndex ?? -1,
        isCorrect,
        timeTaken: userAnswer?.timeTaken || 0
      });
    });

    const score = Math.round((correctAnswers / quiz.questions.length) * 100);
    const isPassed = score >= (quiz.passingMarks / quiz.totalMarks) * 100;

    // Create quiz result
    const result = await QuizResult.create({
      userId: req.user.id,
      quizId: quiz._id,
      score,
      correctAnswers,
      wrongAnswers,
      unanswered,
      answers: processedAnswers,
      totalTimeTaken: totalTimeTaken || 0,
      isPassed
    });

    // Populate result with quiz and user data
    await result.populate('quizId', 'title subject category');
    await result.populate('userId', 'name email');

    res.status(201).json({
      success: true,
      message: 'Quiz submitted successfully',
      result: {
        id: result._id,
        score: result.score,
        correctAnswers: result.correctAnswers,
        wrongAnswers: result.wrongAnswers,
        unanswered: result.unanswered,
        isPassed: result.isPassed,
        rank: result.rank,
        percentile: result.percentile
      }
    });
  } catch (error) {
    console.error('Submit quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error submitting quiz',
      error: error.message
    });
  }
};

// @desc    Get quiz result
// @route   GET /api/quizzes/:id/result
// @access  Private
exports.getQuizResult = async (req, res) => {
  try {
    const result = await QuizResult.findOne({
      userId: req.user.id,
      quizId: req.params.id
    })
      .populate('quizId')
      .populate('userId', 'name email');

    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'Quiz result not found'
      });
    }

    res.status(200).json({
      success: true,
      result
    });
  } catch (error) {
    console.error('Get quiz result error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching quiz result',
      error: error.message
    });
  }
};

// @desc    Create quiz (Admin only)
// @route   POST /api/quizzes
// @access  Private/Admin
exports.createQuiz = async (req, res) => {
  try {
    const { title, subject, category, mbbsYear, questions, scheduledDate, durationMinutes, instructions } = req.body;

    // Validation
    if (!title || !subject || !category || !questions || !scheduledDate || !durationMinutes) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields'
      });
    }

    if (category === 'mbbs' && !mbbsYear) {
      return res.status(400).json({
        success: false,
        message: 'Please provide MBBS year for MBBS category'
      });
    }

    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide at least one question'
      });
    }

    // Validate each question
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.questionText || !q.options || q.options.length !== 4 || q.correctAnswerIndex === undefined) {
        return res.status(400).json({
          success: false,
          message: `Invalid question at index ${i}. Each question must have text, 4 options, and correct answer index.`
        });
      }
    }

    const quizData = {
      title,
      subject,
      category,
      questions,
      scheduledDate,
      durationMinutes,
      instructions,
      createdBy: req.user.id
    };

    if (category === 'mbbs') {
      quizData.mbbsYear = parseInt(mbbsYear);
    }

    const quiz = await Quiz.create(quizData);

    res.status(201).json({
      success: true,
      message: 'Quiz created successfully',
      quiz
    });
  } catch (error) {
    console.error('Create quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error creating quiz',
      error: error.message
    });
  }
};

// @desc    Delete quiz (Admin only)
// @route   DELETE /api/quizzes/:id
// @access  Private/Admin
exports.deleteQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    await quiz.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Quiz deleted successfully'
    });
  } catch (error) {
    console.error('Delete quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error deleting quiz',
      error: error.message
    });
  }
};

// @desc    Get leaderboard for a quiz
// @route   GET /api/quizzes/:id/leaderboard
// @access  Private
exports.getQuizLeaderboard = async (req, res) => {
  try {
    const results = await QuizResult.find({ quizId: req.params.id })
      .populate('userId', 'name email role mbbsYear')
      .sort({ score: -1, submittedAt: 1 })
      .limit(100);

    res.status(200).json({
      success: true,
      count: results.length,
      leaderboard: results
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