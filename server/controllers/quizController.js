const Quiz = require('../models/Quiz');
const QuizResult = require('../models/QuizResult');
const User = require('../models/User');
const { sendEmail } = require('../utils/emailService');
const { buildImmediateResultEmail } = require('../utils/quizEmailTemplates');
const { createNotification } = require('../utils/notificationService');
const {
  canAccessQuiz,
  applyQuizQueryForUser,
  getQuizLiveStatus,
  enrichQuizWithStatus
} = require('../utils/contentAccess');
const { toMongoDoc } = require('../lib/serialize');

// @desc    Get all quizzes with filters
// @route   GET /api/quizzes
// @access  Private
exports.getQuizzes = async (req, res) => {
  try {
    const { category, subject, mbbsYear, upcoming, page = 1, limit = 20 } = req.query;

    let query = applyQuizQueryForUser(req.user, { isActive: true });

    if (category && req.user.role === 'admin') {
      query.category = category;
    }

    if (subject) {
      query.subject = subject;
    }

    if (mbbsYear && req.user.role === 'admin') {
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

    const enrichedQuizzes = quizzes.map((quiz) => enrichQuizWithStatus(quiz));

    let quizzesWithAttempt = enrichedQuizzes;
    if (req.user.role !== 'admin') {
      const quizIds = enrichedQuizzes.map((q) => q._id);
      const userResults = await QuizResult.find({
        userId: req.user.id,
        quizId: { $in: quizIds }
      }).select('quizId');
      const resultsList = Array.isArray(userResults) ? userResults : userResults ? [userResults] : [];
      const attemptedSet = new Set(resultsList.map((r) => String(r.quizId?.id || r.quizId?._id || r.quizId || '')));
      quizzesWithAttempt = enrichedQuizzes.map((quiz) => ({
        ...quiz,
        attempted: attemptedSet.has(quiz._id.toString())
      }));
    }

    res.status(200).json({
      success: true,
      count: quizzesWithAttempt.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      quizzes: quizzesWithAttempt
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

    if (!canAccessQuiz(req.user, quiz)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have access to this quiz'
      });
    }

    const existingResult = await QuizResult.findOne({
      userId: req.user.id,
      quizId: quiz._id
    });

    const { status, start, end } = getQuizLiveStatus(quiz);

    if (req.user.role !== 'admin' && existingResult) {
      return res.status(403).json({
        success: false,
        message: 'You have already submitted this quiz. Results will be available when the quiz window closes.',
        quizStatus: status,
        attempted: true,
        windowStart: start,
        windowEnd: end
      });
    }

    if (req.user.role !== 'admin' && !existingResult) {
      if (status === 'upcoming') {
        return res.status(403).json({
          success: false,
          message: 'This quiz has not started yet. Please return at the scheduled date and time.',
          quizStatus: status,
          windowStart: start,
          windowEnd: end
        });
      }
      if (status === 'closed') {
        return res.status(403).json({
          success: false,
          message: 'The quiz window has closed. You can no longer attempt this quiz.',
          quizStatus: status,
          windowStart: start,
          windowEnd: end
        });
      }
    }

    const quizObj = quiz.toObject();
    delete quizObj.questions;
    quizObj.questions = quiz.questions.map((q) => {
      const question = {
        _id: q._id,
        questionText: q.questionText,
        options: q.options
      };
      if (req.user.role === 'admin') {
        question.correctAnswerIndex = q.correctAnswerIndex;
        question.explanation = q.explanation;
      }
      return question;
    });

    res.status(200).json({
      success: true,
      quiz: enrichQuizWithStatus(quizObj),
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

    if (!canAccessQuiz(req.user, quiz)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have access to this quiz'
      });
    }

    const { status, start, end } = getQuizLiveStatus(quiz);
    if (status !== 'live') {
      return res.status(403).json({
        success: false,
        message:
          status === 'upcoming'
            ? 'This quiz has not started yet. Please wait until the scheduled time.'
            : 'The quiz window has closed. Submissions are no longer accepted.',
        quizStatus: status,
        windowStart: start,
        windowEnd: end
      });
    }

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

    // Send immediate result email (non-blocking)
    if (result.userId?.email) {
      const emailSubject = `Quiz Submitted: ${quiz.title}`;
      sendEmail({
        to: result.userId.email,
        subject: emailSubject,
        html: buildImmediateResultEmail({
          recipient: result.userId,
          quiz,
          result: {
            score: result.score,
            rank: result.rank,
            correctAnswers: result.correctAnswers,
            wrongAnswers: result.wrongAnswers,
            unanswered: result.unanswered,
            isPassed: result.isPassed
          }
        })
      }).catch((err) => console.error('Immediate quiz email failed:', err.message));

      createNotification({
        userId: result.userId._id,
        subject: emailSubject,
        preview: `You submitted "${quiz.title}". Full results will be available when the quiz window closes.`,
        type: 'quiz_result',
        link: `${process.env.CLIENT_URL}/quiz/${quiz._id}/result`,
        mailtoSubject: emailSubject
      }).catch(() => {});
    }

    res.status(201).json({
      success: true,
      message: 'Quiz submitted successfully. Results will be available when the quiz window closes.',
      resultsAvailableAt: end,
      windowEnd: end,
      result: {
        id: result._id,
        submitted: true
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
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    if (!canAccessQuiz(req.user, quiz)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have access to this quiz'
      });
    }

    const result = await QuizResult.findOne({
      userId: req.user.id,
      quizId: req.params.id
    })
      .populate('quizId')
      .populate('userId', 'name email');

    if (!result) {
      const { status, start, end } = getQuizLiveStatus(quiz);

      if (req.user.role !== 'admin' && status === 'closed') {
        return res.status(200).json({
          success: true,
          missed: true,
          message: 'You did not attempt this quiz.',
          quiz: {
            _id: quiz._id,
            title: quiz.title,
            subject: quiz.subject,
            category: quiz.category,
            scheduledDate: quiz.scheduledDate,
            durationMinutes: quiz.durationMinutes
          },
          quizStatus: status,
          windowStart: start,
          windowEnd: end
        });
      }

      return res.status(404).json({
        success: false,
        message: 'Quiz result not found'
      });
    }

    const { status, start, end } = getQuizLiveStatus(quiz);

    if (req.user.role !== 'admin' && status !== 'closed') {
      return res.status(403).json({
        success: false,
        message: 'Results will be available when the quiz window closes.',
        quizStatus: status,
        windowStart: start,
        windowEnd: end,
        attempted: true
      });
    }

    const plainResult = toMongoDoc({ ...result });
    const quizPayload = plainResult.quizId || plainResult.quiz || null;

    res.status(200).json({
      success: true,
      result: plainResult,
      quiz: quizPayload,
      quizStatus: status,
      windowEnd: end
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

    const { notifyNewQuiz } = require('../utils/contentNotify');
    notifyNewQuiz(quiz.toObject ? quiz.toObject() : quiz).catch(() => {});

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

// @desc    Update quiz (Admin only)
// @route   PUT /api/quizzes/:id
// @access  Private/Admin
exports.updateQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    const { status } = getQuizLiveStatus(quiz);
    if (status === 'closed') {
      return res.status(400).json({
        success: false,
        message: 'Cannot edit a quiz that has already closed'
      });
    }

    const {
      title,
      subject,
      category,
      mbbsYear,
      questions,
      scheduledDate,
      durationMinutes,
      instructions,
      isActive
    } = req.body;

    if (questions !== undefined) {
      if (!Array.isArray(questions) || questions.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Please provide at least one question'
        });
      }

      for (let i = 0; i < questions.length; i++) {
        const q = questions[i];
        if (!q.questionText || !q.options || q.options.length !== 4 || q.correctAnswerIndex === undefined) {
          return res.status(400).json({
            success: false,
            message: `Invalid question at index ${i}. Each question must have text, 4 options, and correct answer index.`
          });
        }
      }
    }

    const updateData = {};
    if (title !== undefined) updateData.title = title;
    if (subject !== undefined) updateData.subject = subject;
    if (category !== undefined) updateData.category = category;
    if (scheduledDate !== undefined) updateData.scheduledDate = new Date(scheduledDate);
    if (durationMinutes !== undefined) updateData.durationMinutes = durationMinutes;
    if (instructions !== undefined) updateData.instructions = instructions;
    if (questions !== undefined) updateData.questions = questions;
    if (isActive !== undefined) updateData.isActive = isActive;
    if (category === 'mbbs' && mbbsYear !== undefined) {
      updateData.mbbsYear = parseInt(mbbsYear, 10);
    }

    const updated = await Quiz.findByIdAndUpdate(req.params.id, updateData);

    res.status(200).json({
      success: true,
      message: 'Quiz updated successfully',
      quiz: updated
    });
  } catch (error) {
    console.error('Update quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating quiz',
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
    const quiz = await Quiz.findById(req.params.id);

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    if (!canAccessQuiz(req.user, quiz)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have access to this quiz leaderboard'
      });
    }

    const { status } = getQuizLiveStatus(quiz);
    if (req.user.role !== 'admin' && status !== 'closed') {
      return res.status(403).json({
        success: false,
        message: 'Leaderboard is available after the quiz window closes'
      });
    }

    const results = await QuizResult.find({ quizId: req.params.id })
      .populate('userId', 'name role mbbsYear')
      .sort({ score: -1, submittedAt: 1 })
      .limit(100);

    const leaderboard = results.map((r) => ({
      name: r.userId?.name || 'Unknown',
      score: r.score,
      rank: r.rank,
      role: r.userId?.role,
      mbbsYear: r.userId?.mbbsYear
    }));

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