import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import axios from 'axios';
import toast from 'react-hot-toast';
import { FiCheckCircle, FiXCircle, FiAward, FiHome, FiAlertCircle } from 'react-icons/fi';
import { motion } from 'framer-motion';
import Seo from '../../components/Seo';

const QuizResult = () => {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [result, setResult] = useState(null);
  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);

  useEffect(() => {
    fetchResult();
  }, [quizId]);

  const fetchResult = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await axios.get(`/quizzes/${quizId}/result`);

      if (data.missed) {
        setQuiz(data.quiz);
        setResult({ missed: true });
        setLoading(false);
        return;
      }

      const resultData = data.result || null;
      const quizData =
        data.quiz ||
        resultData?.quizId ||
        resultData?.quiz ||
        null;

      setResult(resultData);
      setQuiz(quizData);
    } catch (err) {
      console.error('Error fetching result:', err);
      if (err.response?.status === 403) {
        navigate(`/quiz/${quizId}/submitted`, { replace: true });
        return;
      }
      setError(
        err.response?.data?.message ||
          'Unable to load your quiz results. Please try again later.'
      );
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-green';
    if (score >= 60) return 'text-amber';
    return 'text-danger';
  };

  const getScoreBgColor = (score) => {
    if (score >= 80) return 'from-emerald-500 via-green to-teal-500';
    if (score >= 60) return 'from-amber-500 via-amber to-orange-400';
    return 'from-rose-600 via-danger to-red-500';
  };

  const handleViewLeaderboard = async () => {
    setLeaderboardLoading(true);
    try {
      await axios.get(`/leaderboard/quiz/${quizId}`);
      navigate(`/leaderboard/${quizId}`);
    } catch (err) {
      const message =
        err.response?.data?.message ||
        'Leaderboard will be available when the quiz window closes.';
      toast.error(message, { duration: 5000 });
    } finally {
      setLeaderboardLoading(false);
    }
  };

  const questions = Array.isArray(quiz?.questions) ? quiz.questions : [];
  const answers = Array.isArray(result?.answers) ? result.answers : [];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50/40 to-indigo-50">
        <Seo title="Quiz Results" noIndex />
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-[3px] border-primary/20 border-t-primary mx-auto mb-4" />
          <p className="text-gray-600 font-medium">Loading your results…</p>
        </div>
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50/40 to-indigo-50 px-4">
        <Seo title="Quiz Results Unavailable" noIndex />
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-white/90 backdrop-blur rounded-2xl shadow-xl border border-white/60 p-8 text-center"
        >
          <div className="w-14 h-14 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
            <FiAlertCircle className="w-7 h-7 text-danger" />
          </div>
          <h1 className="text-xl font-bold text-gray-800 mb-2">Results Unavailable</h1>
          <p className="text-gray-600 mb-6">{error || 'Result not found'}</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={fetchResult}
              className="px-6 py-2.5 bg-primary text-white rounded-xl font-semibold hover:shadow-lg transition-all"
            >
              Try Again
            </button>
            <button
              onClick={() => navigate(-1)}
              className="px-6 py-2.5 border-2 border-gray-200 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-all"
            >
              Go Back
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  if (result.missed) {
    const dashPath = user?.role === 'mbbs' ? '/mbbs/dashboard' : '/mdcat/dashboard';
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-rose-50/30 to-indigo-50/40 px-4 py-10">
        <Seo title="Quiz Missed" noIndex />
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-lg w-full rounded-2xl bg-white p-8 text-center shadow-xl"
        >
          <div className="mx-auto mb-5 text-5xl">📭</div>
          <h1 className="mb-2 text-2xl font-bold text-gray-900">Quiz Window Closed</h1>
          <p className="mb-2 text-lg font-semibold text-gray-800">{quiz?.title}</p>
          <p className="mb-6 text-gray-600">
            You did not attempt this quiz. Don't worry — more tests are scheduled on your dashboard.
            Join early next time to stay on track with your preparation!
          </p>
          <button
            onClick={() => navigate(dashPath)}
            className="w-full rounded-xl bg-gradient-to-r from-primary to-purple px-6 py-3 font-bold text-white shadow-lg"
          >
            View Upcoming Quizzes
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/50 py-8">
      <Seo
        title={`${quiz?.title || 'Quiz'} Results`}
        description={`View your ${quiz?.title || 'quiz'} score, rank, and detailed answer review on MedPrep Pakistan.`}
        noIndex
      />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <span className="inline-block px-4 py-1 rounded-full bg-primary/10 text-primary text-sm font-semibold mb-3">
            Performance Report
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-2 tracking-tight">
            Quiz Results
          </h1>
          <p className="text-gray-600 text-lg">{quiz?.title || 'Your quiz'}</p>
        </motion.div>

        <motion.div
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 180, delay: 0.15 }}
          className="flex justify-center mb-10"
        >
          <div className={`relative w-52 h-52 rounded-full bg-gradient-to-br ${getScoreBgColor(result.score)} p-1 shadow-2xl shadow-primary/20`}>
            <div className="w-full h-full bg-white rounded-full flex flex-col items-center justify-center">
              <span className={`text-5xl font-black ${getScoreColor(result.score)}`}>
                {result.score}%
              </span>
              <span className={`text-sm font-semibold mt-1 ${result.isPassed ? 'text-green' : 'text-danger'}`}>
                {result.isPassed ? 'Passed' : 'Needs Improvement'}
              </span>
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          {[
            { label: 'Score', value: `${result.score}%`, color: getScoreColor(result.score) },
            { label: 'Correct', value: result.correctAnswers ?? 0, color: 'text-green' },
            { label: 'Wrong', value: result.wrongAnswers ?? 0, color: 'text-danger' },
            { label: 'Rank', value: result.rank ? `#${result.rank}` : 'N/A', color: 'text-amber' }
          ].map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 + index * 0.08 }}
              className="bg-white/80 backdrop-blur rounded-2xl shadow-lg border border-white/60 p-6 text-center hover:shadow-xl transition-shadow"
            >
              <div className={`text-3xl font-bold ${stat.color} mb-1`}>{stat.value}</div>
              <div className="text-sm text-gray-500 font-medium">{stat.label}</div>
            </motion.div>
          ))}
        </div>

        <div className="bg-white/90 backdrop-blur rounded-3xl shadow-xl border border-white/60 p-6 sm:p-8 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Answer Review</h2>

          {questions.length === 0 ? (
            <div className="text-center py-10 text-gray-500">
              <p>Detailed question review is not available for this quiz.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {questions.map((question, index) => {
                const userAnswer = answers[index] || {};
                const isCorrect = Boolean(userAnswer.isCorrect);
                const selectedIndex = userAnswer.selectedOptionIndex;
                const options = Array.isArray(question.options) ? question.options : [];

                return (
                  <motion.div
                    key={question._id || index}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 * index }}
                    className="border border-gray-100 rounded-2xl p-5 bg-gray-50/50"
                  >
                    <div className="flex items-start gap-3 mb-4">
                      <span className="flex-shrink-0 w-9 h-9 bg-white shadow-sm rounded-xl flex items-center justify-center font-bold text-sm text-primary">
                        {index + 1}
                      </span>
                      <p className="text-gray-800 font-medium leading-relaxed flex-1">
                        {question.questionText || 'Question unavailable'}
                      </p>
                    </div>

                    <div className="space-y-2 ml-12">
                      {options.map((option, optIndex) => {
                        const isSelected = selectedIndex === optIndex;
                        const isCorrectOption = question.correctAnswerIndex === optIndex;

                        return (
                          <div
                            key={optIndex}
                            className={`p-3 rounded-xl border-2 transition-colors ${
                              isCorrectOption
                                ? 'border-green/40 bg-green/5'
                                : isSelected && !isCorrect
                                ? 'border-danger/40 bg-danger/5'
                                : 'border-gray-100 bg-white'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-sm text-gray-500">
                                  {String.fromCharCode(65 + optIndex)}.
                                </span>
                                <span className="text-gray-800">{option}</span>
                              </div>
                              {isCorrectOption && <FiCheckCircle className="w-5 h-5 text-green flex-shrink-0" />}
                              {isSelected && !isCorrect && (
                                <FiXCircle className="w-5 h-5 text-danger flex-shrink-0" />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-4 ml-12">
                      {isCorrect ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-green/10 text-green text-sm font-semibold rounded-full">
                          <FiCheckCircle className="w-4 h-4" />
                          Correct
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-danger/10 text-danger text-sm font-semibold rounded-full">
                          <FiXCircle className="w-4 h-4" />
                          Incorrect
                        </span>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center pb-8">
          <button
            onClick={handleViewLeaderboard}
            disabled={leaderboardLoading}
            className="flex items-center justify-center gap-2 px-8 py-3.5 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-2xl font-semibold shadow-lg shadow-amber/25 hover:shadow-xl transition-all disabled:opacity-60"
          >
            <FiAward className="w-5 h-5" />
            <span>{leaderboardLoading ? 'Checking…' : 'View Leaderboard'}</span>
          </button>
          <button
            onClick={() => navigate(user?.role === 'mdcat' ? '/mdcat/dashboard' : '/mbbs/dashboard')}
            className="flex items-center justify-center gap-2 px-8 py-3.5 bg-white border-2 border-gray-200 text-gray-700 rounded-2xl font-semibold hover:border-primary/30 hover:shadow-md transition-all"
          >
            <FiHome className="w-5 h-5" />
            <span>Back to Dashboard</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default QuizResult;
