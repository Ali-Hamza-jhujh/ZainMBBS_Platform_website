const { body, validationResult } = require('express-validator');

// Validation middleware
exports.validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(err => ({
        field: err.param,
        message: err.msg
      }))
    });
  }
  next();
};

// Registration validation rules
exports.registerValidation = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ min: 2, max: 50 }).withMessage('Name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z\s'-]+$/).withMessage('Name can only contain letters, spaces, hyphens, and apostrophes'),
  
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email')
    .normalizeEmail(),
  
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),
  
  body('confirmPassword')
    .notEmpty().withMessage('Please confirm your password')
    .custom((value, { req }) => value === req.body.password).withMessage('Passwords do not match'),
  
  body('role')
    .notEmpty().withMessage('Role is required')
    .isIn(['mdcat', 'mbbs']).withMessage('Invalid role'),
  
  body('mbbsYear')
    .if(body('role').equals('mbbs'))
    .notEmpty().withMessage('MBBS year is required for MBBS students')
    .isInt({ min: 1, max: 5 }).withMessage('MBBS year must be between 1 and 5')
];

// Login validation rules
exports.loginValidation = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email')
    .normalizeEmail(),
  
  body('password')
    .notEmpty().withMessage('Password is required')
];

// Quiz submission validation
exports.quizSubmissionValidation = [
  body('answers')
    .isArray().withMessage('Answers must be an array')
    .notEmpty().withMessage('Answers cannot be empty'),
  
  body('totalTimeTaken')
    .isInt({ min: 0 }).withMessage('Total time taken must be a positive number')
];

// Survey validation
exports.surveyValidation = [
  body('satisfaction')
    .notEmpty().withMessage('Satisfaction level is required')
    .isIn(['Very satisfied', 'Satisfied', 'Neutral', 'Unsatisfied']).withMessage('Invalid satisfaction level'),
  
  body('subjectFeedback')
    .optional()
    .isArray().withMessage('Subject feedback must be an array'),
  
  body('suggestions')
    .optional()
    .trim()
    .isLength({ max: 1000 }).withMessage('Suggestions cannot exceed 1000 characters')
];