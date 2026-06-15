const mongoose = require('mongoose');

const quizResultSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required']
  },
  quizId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Quiz',
    required: [true, 'Quiz ID is required']
  },
  score: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },
  correctAnswers: {
    type: Number,
    required: true,
    min: 0
  },
  wrongAnswers: {
    type: Number,
    required: true,
    min: 0
  },
  unanswered: {
    type: Number,
    default: 0,
    min: 0
  },
  answers: {
    type: [{
      questionId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true
      },
      selectedOptionIndex: {
        type: Number,
        min: -1, // -1 means unanswered
        max: 3
      },
      isCorrect: {
        type: Boolean,
        required: true
      },
      timeTaken: {
        type: Number // in seconds
      }
    }],
    required: true
  },
  totalTimeTaken: {
    type: Number, // in seconds
    required: true
  },
  isPassed: {
    type: Boolean,
    default: false
  },
  rank: {
    type: Number
  },
  percentile: {
    type: Number
  },
  submittedAt: {
    type: Date,
    default: Date.now
  }
});

// Compound index to ensure one result per user per quiz
quizResultSchema.index({ userId: 1, quizId: 1 }, { unique: true });

// Index for leaderboard queries
quizResultSchema.index({ quizId: 1, score: -1 });
quizResultSchema.index({ userId: 1, submittedAt: -1 });
quizResultSchema.index({ score: -1, submittedAt: 1 });
quizResultSchema.index({ isPassed: 1 });

// Calculate rank after saving
quizResultSchema.post('save', async function() {
  try {
    // Get all results for this quiz sorted by score
    const results = await this.constructor.find({ quizId: this.quizId })
      .sort({ score: -1, submittedAt: 1 })
      .select('_id score');
    
    // Update ranks
    for (let i = 0; i < results.length; i++) {
      await this.constructor.findByIdAndUpdate(results[i]._id, {
        rank: i + 1,
        percentile: ((results.length - i) / results.length) * 100
      });
    }
  } catch (error) {
    console.error('Error calculating ranks:', error);
  }
});

module.exports = mongoose.model('QuizResult', quizResultSchema);