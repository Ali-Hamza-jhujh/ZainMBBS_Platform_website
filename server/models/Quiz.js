const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  questionText: {
    type: String,
    required: [true, 'Question text is required'],
    trim: true
  },
  options: {
    type: [String],
    required: [true, 'Please provide 4 options'],
    validate: {
      validator: function(options) {
        return options.length === 4;
      },
      message: 'Each question must have exactly 4 options'
    }
  },
  correctAnswerIndex: {
    type: Number,
    required: [true, 'Please specify the correct answer index'],
    min: 0,
    max: 3,
    validate: {
      validator: function(value) {
        return Number.isInteger(value) && value >= 0 && value <= 3;
      },
      message: 'Correct answer index must be 0, 1, 2, or 3'
    }
  },
  explanation: {
    type: String,
    trim: true
  }
}, { _id: true });

const quizSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please provide a quiz title'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  subject: {
    type: String,
    required: [true, 'Please specify the subject'],
    trim: true
  },
  category: {
    type: String,
    enum: ['mdcat', 'mbbs'],
    required: [true, 'Please specify the category (mdcat or mbbs)']
  },
  mbbsYear: {
    type: Number,
    min: 1,
    max: 5,
    validate: {
      validator: function(value) {
        if (this.category === 'mbbs') {
          return value >= 1 && value <= 5;
        }
        return true;
      },
      message: 'MBBS year must be between 1 and 5 for MBBS category'
    }
  },
  questions: {
    type: [questionSchema],
    required: [true, 'Please add at least one question'],
    validate: {
      validator: function(questions) {
        return questions.length > 0;
      },
      message: 'Quiz must have at least one question'
    }
  },
  scheduledDate: {
    type: Date,
    required: [true, 'Please specify the scheduled date']
  },
  durationMinutes: {
    type: Number,
    required: [true, 'Please specify the duration in minutes'],
    min: [5, 'Duration must be at least 5 minutes'],
    max: [180, 'Duration cannot exceed 180 minutes']
  },
  isActive: {
    type: Boolean,
    default: true
  },
  totalMarks: {
    type: Number
  },
  passingMarks: {
    type: Number
  },
  instructions: {
    type: String,
    maxlength: [1000, 'Instructions cannot exceed 1000 characters']
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Calculate total marks before saving
quizSchema.pre('save', function(next) {
  this.totalMarks = this.questions.length;
  this.passingMarks = Math.ceil(this.questions.length * 0.4); // 40% passing
  this.updatedAt = Date.now();
  next();
});

// Virtual for checking if quiz is upcoming
quizSchema.virtual('isUpcoming').get(function() {
  return new Date(this.scheduledDate) > new Date();
});

// Virtual for checking if quiz is live
quizSchema.virtual('isLive').get(function() {
  const now = new Date();
  const scheduledDate = new Date(this.scheduledDate);
  const endTime = new Date(scheduledDate.getTime() + this.durationMinutes * 60000);
  return now >= scheduledDate && now <= endTime;
});

// Index for faster queries
quizSchema.index({ category: 1, subject: 1, scheduledDate: 1 });
quizSchema.index({ category: 1, mbbsYear: 1, scheduledDate: 1 });

module.exports = mongoose.model('Quiz', quizSchema);