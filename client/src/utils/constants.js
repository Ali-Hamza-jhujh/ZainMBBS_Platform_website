// Application constants

export const ROLES = {
  MDCAT: 'mdcat',
  MBBS: 'mbbs',
  ADMIN: 'admin'
};

export const MBBS_YEARS = [
  { value: 1, label: '1st Year' },
  { value: 2, label: '2nd Year' },
  { value: 3, label: '3rd Year' },
  { value: 4, label: '4th Year' },
  { value: 5, label: '5th Year' }
];

export const MDCAT_SUBJECTS = [
  'Biology',
  'Chemistry',
  'Physics',
  'English',
  'Logical Reasoning'
];

export const MBBS_SUBJECTS = {
  1: ['Anatomy', 'Physiology', 'Biochemistry', 'Histology'],
  2: ['Pathology', 'Pharmacology', 'Microbiology', 'Forensic Medicine'],
  3: ['Community Medicine', 'Medicine', 'Surgery', 'Pediatrics'],
  4: ['Obstetrics & Gynecology', 'ENT', 'Ophthalmology', 'Dermatology'],
  5: ['Orthopedics', 'Psychiatry', 'Radiology', 'Anesthesia']
};

export const SATISFACTION_LEVELS = [
  { value: 'Very satisfied', label: 'Very Satisfied', color: 'bg-green-500' },
  { value: 'Satisfied', label: 'Satisfied', color: 'bg-blue-500' },
  { value: 'Neutral', label: 'Neutral', color: 'bg-yellow-500' },
  { value: 'Unsatisfied', label: 'Unsatisfied', color: 'bg-red-500' }
];

export const QUIZ_STATUS = {
  UPCOMING: 'upcoming',
  ACTIVE: 'active',
  COMPLETED: 'completed',
  EXPIRED: 'expired'
};

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    VERIFY_EMAIL: '/auth/verify-email',
    ME: '/auth/me',
    LOGOUT: '/auth/logout'
  },
  NOTES: {
    GET_ALL: '/notes',
    GET_ONE: '/notes/:id',
    UPLOAD: '/notes',
    DELETE: '/notes/:id'
  },
  QUIZZES: {
    GET_ALL: '/quizzes',
    GET_ONE: '/quizzes/:id',
    SUBMIT: '/quizzes/:id/submit',
    RESULTS: '/quizzes/:id/results'
  },
  LEADERBOARD: {
    GET: '/leaderboard',
    GET_QUIZ: '/leaderboard/:quizId'
  },
  SURVEY: {
    SUBMIT: '/survey/submit',
    CHECK: '/survey/check'
  },
  ADMIN: {
    STATS: '/admin/stats',
    STUDENTS: '/admin/students',
    RESULTS: '/admin/results',
    SURVEYS: '/admin/surveys'
  }
};

export const COLORS = {
  PRIMARY: '#185FA5',
  PURPLE: '#534AB7',
  GREEN: '#27500A',
  AMBER: '#854F0B',
  RED: '#791F1F',
  NAVY: '#042C53'
};

export const TOAST_MESSAGES = {
  LOGIN_SUCCESS: 'Welcome back!',
  LOGOUT_SUCCESS: 'Logged out successfully',
  REGISTER_SUCCESS: 'Registration successful! Please verify your email.',
  QUIZ_SUBMITTED: 'Quiz submitted successfully!',
  NOTE_UPLOADED: 'Note uploaded successfully!',
  SURVEY_SUBMITTED: 'Thank you for your feedback!',
  ERROR_GENERIC: 'Something went wrong. Please try again.',
  ERROR_NETWORK: 'Network error. Please check your connection.',
  ERROR_UNAUTHORIZED: 'Please login to continue.'
};

export const VALIDATION_MESSAGES = {
  REQUIRED_FIELD: 'This field is required',
  INVALID_EMAIL: 'Please enter a valid email address',
  PASSWORD_TOO_SHORT: 'Password must be at least 6 characters',
  PASSWORD_WEAK: 'Password must contain uppercase, lowercase, and number',
  PASSWORDS_DONT_MATCH: 'Passwords do not match',
  INVALID_NAME: 'Name can only contain letters, spaces, hyphens, and apostrophes'
};