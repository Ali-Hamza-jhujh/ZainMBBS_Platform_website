import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import axios from 'axios';
import { FiCheckCircle, FiXCircle, FiAward, FiTrendingUp, FiHome } from 'react-icons/fi';
import { motion } from 'framer-motion';

const QuizResult = () => {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [result, setResult] = useState(null);
  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchResult();
  }, [quizId]);

  const fetchResult = async () => {
    try {
      const { data } = await axios.get(`/quizzes/${quizId}/result`);
      setResult(data.result);
      setQuiz(data.result.quizId);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching result:', error);
      setLoading(false);
    }
  };

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-green';
    if (score >= 60) return 'text-amber';
    return 'text-danger';
  };

  const getScoreBgColor = (score) => {
    if (score >= 80) return 'from-green to-green-light';
    if (score >= 60) return 'from-amber to-amber-light';
    return 'from-danger to-danger-light';
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">Result not found</p>
          <button
            onClick={() => navigate(-1)}
            className="px-6 py-2 bg-primary text-white rounded-lg"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Quiz Results</h1>
          <p className="text-gray-600">{quiz.title}</p>
        </div>

        {/* Score Circle */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 200, delay: 0.2 }}
          className="flex justify-center mb-8"
        >
          <div className={`w-48 h-48 rounded-full bg-gradient-to-br ${getScoreBgColor(result.score)} flex items-center justify-center shadow-2xl`}>
            <div className="w-40 h-40 bg-white rounded-full flex flex-col items-center justify-center">
              <span className={`text-5xl font-bold ${getScoreColor(result.score)}`}>
                {result.score}%
              </span>
              <span className="text-sm text-gray-600 mt-1">
                {result.isPassed ? 'Passed' : 'Failed'}
              </span>
            </div>
          </div>
        </motion.div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white rounded-xl shadow-card p-6 text-center"
          >
            <div className={`text-3xl font-bold ${getScoreColor(result.score)} mb-2`}>
              {result.score}%
            </div>
            <div className="text-sm text-gray-600">Score</div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-white rounded-xl shadow-card p-6 text-center"
          >
            <div className="text-3xl font-bold text-green mb-2">
              {result.correctAnswers}
            </div>
            <div className="text-sm text-gray-600">Correct</div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="bg-white rounded-xl shadow-card p-6 text-center"
          >
            <div className="text-3xl font-bold text-danger mb-2">
              {result.wrongAnswers}
            </div>
            <div className="text-sm text-gray-600">Wrong</div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="bg-white rounded-xl shadow-card p-6 text-center"
          >
            <div className="text-3xl font-bold text-amber mb-2">
              #{result.rank || 'N/A'}
            </div>
            <div className="text-sm text-gray-600">Rank</div>
          </motion.div>
        </div>

        {/* Answer Review */}
        <div className="bg-white rounded-2xl shadow-card p-8 mb-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Answer Review</h2>
          <div className="space-y-6">
            {quiz.questions.map((question, index) => {
              const userAnswer = result.answers[index];
              const isCorrect = userAnswer.isCorrect;
              const selectedIndex = userAnswer.selectedOptionIndex;

              return (
                <div key={index} className="border-b border-gray-200 pb-6 last:border-b-0">
                  <div className="flex items-start space-x-3 mb-4">
                    <span className="flex-shrink-0 w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center font-bold text-sm">
                      {index + 1}
                    </span>
                    <div className="flex-1">
                      <p className="text-gray-800 font-medium mb-3">{question.questionText}</p>
                      
                      <div className="space-y-2">
                        {question.options.map((option, optIndex) => {
                          const isSelected = selectedIndex === optIndex;
                          const isCorrectOption = question.correctAnswerIndex === optIndex;

                          return (
                            <div
                              key={optIndex}
                              className={`p-3 rounded-lg border-2 ${
                                isCorrectOption
                                  ? 'border-green bg-green/5'
                                  : isSelected && !isCorrect
                                  ? 'border-danger bg-danger/5'
                                  : 'border-gray-200'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-2">
                                  <span className="font-semibold text-sm text-gray-700">
                                    {String.fromCharCode(65 + optIndex)}.
                                  </span>
                                  <span className="text-gray-800">{option}</span>
                                </div>
                                {isCorrectOption && (
                                  <FiCheckCircle className="w-5 h-5 text-green" />
                                )}
                                {isSelected && !isCorrect && (
                                  <FiXCircle className="w-5 h-5 text-danger" />
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Status Badge */}
                      <div className="mt-3">
                        {isCorrect ? (
                          <span className="inline-flex items-center space-x-1 px-3 py-1 bg-green/10 text-green text-sm font-semibold rounded-full">
                            <FiCheckCircle className="w-4 h-4" />
                            <span>Correct</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center space-x-1 px-3 py-1 bg-danger/10 text-danger text-sm font-semibold rounded-full">
                            <FiXCircle className="w-4 h-4" />
                            <span>Wrong</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={() => navigate(`/quiz/${quizId}/leaderboard`)}
            className="flex items-center justify-center space-x-2 px-8 py-3 bg-gradient-to-r from-amber to-amber-light text-white rounded-xl font-semibold hover:shadow-lg transition-all"
          >
            <FiAward className="w-5 h-5" />
            <span>View Leaderboard</span>
          </button>
          <button
            onClick={() => navigate(user.role === 'mdcat' ? '/mdcat/dashboard' : '/mbbs/dashboard')}
            className="flex items-center justify-center space-x-2 px-8 py-3 bg-white border-2 border-gray-200 text-gray-700 rounded-xl font-semibold hover:border-gray-300 transition-all"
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