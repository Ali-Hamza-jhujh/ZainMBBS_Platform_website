const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please provide a title for the note'],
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
        // mbbsYear is required only if category is 'mbbs'
        if (this.category === 'mbbs') {
          return value >= 1 && value <= 5;
        }
        return true;
      },
      message: 'MBBS year must be between 1 and 5 for MBBS category'
    }
  },
  fileUrl: {
    type: String,
    required: [true, 'Please provide the file URL']
  },
  filePublicId: {
    type: String,
    required: true
  },
  fileSize: {
    type: Number
  },
  pageCount: {
    type: Number
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  description: {
    type: String,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  downloads: {
    type: Number,
    default: 0
  },
  views: {
    type: Number,
    default: 0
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

// Update the updatedAt timestamp before saving
oteSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Index for faster queries
noteSchema.index({ category: 1, subject: 1 });
noteSchema.index({ category: 1, mbbsYear: 1, subject: 1 });
noteSchema.index({ title: 'text', subject: 'text' });

module.exports = mongoose.model('Note', noteSchema);