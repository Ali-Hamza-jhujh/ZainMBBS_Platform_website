const recalculateRanksForQuiz = async (quizId) => {
  // Lazy require: QuizResult.js requires this file, so requiring it at the
  // top of this module creates a circular dependency. At top-level load time,
  // QuizResult.js may not have finished executing yet, so its module.exports
  // would still be the default empty object — breaking QuizResult.find/etc.
  // Requiring it here instead, inside the function, defers the require until
  // this function actually RUNS (well after both modules have fully loaded),
  // by which point QuizResult.js's real exports are in place.
  const QuizResult = require('../models/QuizResult');

  const results = await QuizResult.find({ quizId })
    .sort({ score: -1, submittedAt: 1 })
    .select('_id score');

  for (let i = 0; i < results.length; i++) {
    await QuizResult.findByIdAndUpdate(results[i]._id, {
      rank: i + 1,
      percentile: results.length > 0 ? ((results.length - i) / results.length) * 100 : 0
    });
  }
};

module.exports = { recalculateRanksForQuiz };