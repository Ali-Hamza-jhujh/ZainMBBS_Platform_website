const SUBJECT_OPTIONS = [
  'Biology',
  'Chemistry',
  'Physics',
  'English',
  'Logical Reasoning',
  'Anatomy',
  'Physiology',
  'Biochemistry',
  'Pathology',
  'Pharmacology',
  'Microbiology'
];

const DEFAULT_SURVEY_QUESTIONS = [
  {
    id: 'satisfaction',
    type: 'satisfaction',
    question: 'How satisfied are you with the study materials on MedPrep Pakistan?',
    required: true
  },
  {
    id: 'subjects',
    type: 'multiselect',
    question: 'Which subjects need more notes, books, or practice material?',
    options: SUBJECT_OPTIONS,
    required: false
  },
  {
    id: 'rating',
    type: 'rating',
    question: 'How would you rate our quizzes and test preparation features?',
    required: true,
    max: 5
  },
  {
    id: 'recommend',
    type: 'recommend',
    question: 'Would you recommend MedPrep Pakistan to a fellow MDCAT/MBBS student?',
    required: true
  },
  {
    id: 'suggestions',
    type: 'text',
    question: 'Any suggestions to help us improve your learning experience?',
    placeholder: 'Share your thoughts about notes, books, quizzes, or the platform…',
    required: false,
    maxLength: 1000
  }
];

const getMonthYear = (date = new Date()) => ({
  month: date.toLocaleString('default', { month: 'long' }),
  year: date.getFullYear()
});

const getLastDayOfMonth = (year, monthName) => {
  const monthIndex = new Date(`${monthName} 1, ${year}`).getMonth();
  return new Date(year, monthIndex + 1, 0).getDate();
};

const resolveSurveyQuestions = (config) => {
  if (config?.useCustomQuestions && Array.isArray(config.customQuestions) && config.customQuestions.length > 0) {
    return config.customQuestions;
  }
  return DEFAULT_SURVEY_QUESTIONS;
};

module.exports = {
  SUBJECT_OPTIONS,
  DEFAULT_SURVEY_QUESTIONS,
  getMonthYear,
  getLastDayOfMonth,
  resolveSurveyQuestions
};
