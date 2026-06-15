const mongoose = require('mongoose');

const surveySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required']
  },
  satisfaction: {
    type: String,
    enum: ['Very satisfied', 'Satisfied', 'Neutral', 'Unsatisfied'],
    required: [true, 'Please provide satisfaction level']
  },
  subjectFeedback: {
    type: [String],
    validate: {
      validator: function(subjects) {
        const validSubjects = ['Biology', 'Chemistry', 'Physics', 'English', 'Anatomy', 'Physiology', 'Biochemistry', 'Pathology', 'Pharmacology', 'Microbiology', 'Forensic Medicine', 'Community Medicine'];
        return subjects.every(subject => validSubjects.includes(subject));
      },
      message: 'Invalid subject in feedback'
    }
  },
  suggestions: {
    type: String,
    maxlength: [1000, 'Suggestions cannot exceed 1000 characters'],
    trim: true
  },
  rating: {
    type: Number,
    min: 1,
    max: 5
  },
  wouldRecommend: {
    type: Boolean
  },
  submittedAt: {
    type: Date,
    default: Date.now
  },
  month: {
    type: String,
    required: true
  },
  year: {
    type: Number,
    required: true
  }
});

// Set month and year before saving
surveySchema.pre('save', function(next) {
  const date = new Date(this.submittedAt);
  this.month = date.toLocaleString('default', { month: 'long' });
  this.year = date.getFullYear();
  next();
});

// Compound index to prevent duplicate submissions in the same month
surveySchema.index({ userId: 1, month: 1, year: 1 }, { unique: true });

// Index for admin queries
surveySchema.index({ submittedAt: -1 });
surveySchema.index({ satisfaction: 1 });

module.exports = mongoose.model('Survey', surveySchema);