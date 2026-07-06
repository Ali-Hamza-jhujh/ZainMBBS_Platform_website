const getQuizWindow = (quiz) => {
  const start = new Date(quiz.scheduledDate);
  const end = new Date(start.getTime() + (quiz.durationMinutes || 30) * 60000);
  return { start, end };
};

const getQuizLiveStatus = (quiz) => {
  const now = new Date();
  const { start, end } = getQuizWindow(quiz);

  if (now < start) {
    return { status: 'upcoming', start, end };
  }
  if (now <= end) {
    return { status: 'live', start, end };
  }
  return { status: 'closed', start, end };
};

const canAccessNote = (user, note) => {
  if (!user || !note) return false;
  if (user.role === 'admin') return true;
  if (note.category === 'mdcat' && user.role === 'mdcat') return true;
  if (
    note.category === 'mbbs' &&
    user.role === 'mbbs' &&
    user.mbbsYear === note.mbbsYear
  ) {
    return true;
  }
  return false;
};

const canAccessQuiz = (user, quiz) => {
  if (!user || !quiz) return false;
  if (user.role === 'admin') return true;
  if (quiz.category === 'mdcat' && user.role === 'mdcat') return true;
  if (
    quiz.category === 'mbbs' &&
    user.role === 'mbbs' &&
    user.mbbsYear === quiz.mbbsYear
  ) {
    return true;
  }
  return false;
};

const applyNoteQueryForUser = (user, query = {}) => {
  if (!user || user.role === 'admin') return query;

  if (user.role === 'mdcat') {
    return { ...query, category: 'mdcat' };
  }

  if (user.role === 'mbbs') {
    return { ...query, category: 'mbbs', mbbsYear: user.mbbsYear };
  }

  return query;
};

const applyQuizQueryForUser = (user, query = {}) => {
  if (!user || user.role === 'admin') return query;

  if (user.role === 'mdcat') {
    return { ...query, category: 'mdcat' };
  }

  if (user.role === 'mbbs') {
    return { ...query, category: 'mbbs', mbbsYear: user.mbbsYear };
  }

  return query;
};

const sanitizeNote = (note, user) => {
  const sanitized = { ...note };
  if (user?.role !== 'admin') {
    delete sanitized.fileUrl;
    delete sanitized.filePublicId;
  }
  return sanitized;
};

const enrichQuizWithStatus = (quiz) => {
  const { status, start, end } = getQuizLiveStatus(quiz);
  return {
    ...quiz,
    quizStatus: status,
    windowStart: start,
    windowEnd: end,
    isLive: status === 'live',
    isUpcoming: status === 'upcoming',
    isClosed: status === 'closed'
  };
};

module.exports = {
  getQuizWindow,
  getQuizLiveStatus,
  canAccessNote,
  canAccessQuiz,
  applyNoteQueryForUser,
  applyQuizQueryForUser,
  sanitizeNote,
  enrichQuizWithStatus
};
