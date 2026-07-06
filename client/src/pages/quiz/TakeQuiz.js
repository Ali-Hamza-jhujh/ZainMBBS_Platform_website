import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { FiClock, FiChevronLeft, FiChevronRight, FiCheck, FiCalendar, FiLock } from 'react-icons/fi';
import { motion } from 'framer-motion';
import { formatDateTime } from '../../utils/helpers';

const TakeQuiz = () => {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState(null);
  const [quizBlocked, setQuizBlocked] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchQuiz();
  }, [quizId]);

  useEffect(() => {
    if (timeRemaining > 0) {
      const timer = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            handleSubmit(true); // Auto-submit when time runs out
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [timeRemaining]);

  const fetchQuiz = async () => {
    try {
      const { data } = await axios.get(`/quizzes/${quizId}`);

      if (data.attempted) {
        if (data.quiz?.quizStatus === 'closed') {
          navigate(`/quiz/${quizId}/result`);
        } else {
          navigate(`/quiz/${quizId}/submitted`);
        }
        return;
      }

      setQuiz(data.quiz);
      setTimeRemaining(data.quiz.durationMinutes * 60);
      setAnswers(new Array(data.quiz.questions.length).fill({ selectedOptionIndex: -1 }));
      setLoading(false);
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to load quiz';
      const windowStart = error.response?.data?.windowStart;
      const windowEnd = error.response?.data?.windowEnd;
      const quizStatus = error.response?.data?.quizStatus;

      if (error.response?.status === 403) {
        setQuizBlocked({ message, windowStart, windowEnd, quizStatus });
        setLoading(false);
        return;
      }

      toast.error(message);
      navigate(-1);
    }
  };

  const handleOptionSelect = (optionIndex) => {
    const newAnswers = [...answers];
    newAnswers[currentQuestion] = { selectedOptionIndex: optionIndex };
    setAnswers(newAnswers);
  };

  const handleNext = () => {
    if (currentQuestion < quiz.questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    }
  };

  const handlePrevious = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1);
    }
  };

  const handleSubmit = async (autoSubmit = false) => {
    if (!autoSubmit) {
      const confirmed = window.confirm('Are you sure you want to submit the quiz? You cannot change your answers after submission.');
      if (!confirmed) return;
    }

    setSubmitting(true);

    try {
      const totalTimeTaken = (quiz.durationMinutes * 60) - timeRemaining;
      const { data } = await axios.post(`/quizzes/${quizId}/submit`, {
        answers,
        totalTimeTaken
      });

      toast.success(data.message || 'Quiz submitted successfully!');
      navigate(`/quiz/${quizId}/submitted`);
    } catch (error) {
      console.error('Error submitting quiz:', error);
       const message =
    error.response?.data?.errors?.[0]?.message ||
    error.response?.data?.message ||
    'Failed to submit quiz';
      toast.error(message);
      setSubmitting(false);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getProgress = () => {
    return ((currentQuestion + 1) / quiz.questions.length) * 100;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (quizBlocked) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-card max-w-lg w-full p-8 text-center">
          <div className="w-16 h-16 bg-amber/10 rounded-full flex items-center justify-center mx-auto mb-4">
            {quizBlocked.quizStatus === 'upcoming' ? (
              <FiCalendar className="w-8 h-8 text-amber" />
            ) : (
              <FiLock className="w-8 h-8 text-gray-500" />
            )}
          </div>
          <h1 className="text-xl font-bold text-gray-800 mb-2">
            {quizBlocked.quizStatus === 'upcoming' ? 'Quiz Not Yet Open' : 'Quiz Window Closed'}
          </h1>
          <p className="text-gray-600 mb-6">{quizBlocked.message}</p>
          {quizBlocked.windowStart && (
            <div className="bg-gray-50 rounded-xl p-4 text-sm text-gray-700 mb-6 text-left space-y-2">
              <p><strong>Opens:</strong> {formatDateTime(quizBlocked.windowStart)}</p>
              {quizBlocked.windowEnd && (
                <p><strong>Closes:</strong> {formatDateTime(quizBlocked.windowEnd)}</p>
              )}
            </div>
          )}
          <button
            onClick={() => navigate(-1)}
            className="px-6 py-3 bg-primary text-white rounded-xl font-semibold hover:bg-primary-dark transition-colors"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const question = quiz.questions[currentQuestion];
  const selectedAnswer = answers[currentQuestion]?.selectedOptionIndex;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-xl font-bold text-gray-800">{quiz.title}</h1>
              <p className="text-sm text-gray-600 mt-1">
                Question {currentQuestion + 1} of {quiz.questions.length}
              </p>
            </div>
            <div className={`flex items-center space-x-2 px-4 py-2 rounded-lg ${
              timeRemaining < 300 ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'
            }`}>
              <FiClock className="w-5 h-5" />
              <span className="font-bold text-lg">{formatTime(timeRemaining)}</span>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-gray-200 rounded-full h-2">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${getProgress()}%` }}
              className="bg-gradient-to-r from-primary to-purple h-2 rounded-full"
            />
          </div>
        </div>
      </div>

      {/* Question Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <motion.div
          key={currentQuestion}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          className="bg-white rounded-2xl shadow-card p-8"
        >
          {/* Question Text */}
          <div className="mb-8">
            <div className="flex items-start space-x-3">
              <span className="flex-shrink-0 w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center font-bold text-sm">
                {currentQuestion + 1}
              </span>
              <p className="text-lg text-gray-800 font-medium leading-relaxed">
                {question.questionText}
              </p>
            </div>
          </div>

          {/* Options */}
          <div className="space-y-4">
            {question.options.map((option, index) => (
              <motion.button
                key={index}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => handleOptionSelect(index)}
                className={`w-full p-4 rounded-xl border-2 text-left transition-all ${
                  selectedAnswer === index
                    ? 'border-primary bg-primary/5 shadow-md'
                    : 'border-gray-200 hover:border-primary/50 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                    selectedAnswer === index
                      ? 'border-primary bg-primary'
                      : 'border-gray-300'
                  }`}>
                    {selectedAnswer === index && (
                      <FiCheck className="w-4 h-4 text-white" />
                    )}
                  </div>
                  <span className="flex-shrink-0 w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center font-semibold text-sm text-gray-700">
                    {String.fromCharCode(65 + index)}
                  </span>
                  <span className="text-gray-800">{option}</span>
                </div>
              </motion.button>
            ))}
          </div>
        </motion.div>

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between mt-8">
          <button
            onClick={handlePrevious}
            disabled={currentQuestion === 0}
            className="flex items-center space-x-2 px-6 py-3 bg-white border-2 border-gray-200 rounded-xl font-semibold text-gray-700 hover:border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            <FiChevronLeft className="w-5 h-5" />
            <span>Previous</span>
          </button>

          {currentQuestion === quiz.questions.length - 1 ? (
            <button
              onClick={() => handleSubmit(false)}
              disabled={submitting}
              className="flex items-center space-x-2 px-8 py-3 bg-gradient-to-r from-green to-green-light rounded-xl font-semibold text-white hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              {submitting ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div>
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <FiCheck className="w-5 h-5" />
                  <span>Submit Quiz</span>
                </>
              )}
            </button>
          ) : (
            <button
              onClick={handleNext}
              className="flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-primary to-primary-dark rounded-xl font-semibold text-white hover:shadow-lg transition-all"
            >
              <span>Next Question</span>
              <FiChevronRight className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Question Navigator */}
        <div className="mt-8 bg-white rounded-2xl shadow-card p-6">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Question Navigator</h3>
          <div className="grid grid-cols-10 gap-2">
            {quiz.questions.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentQuestion(index)}
                className={`w-10 h-10 rounded-lg font-semibold text-sm transition-all ${
                  index === currentQuestion
                    ? 'bg-primary text-white shadow-md'
                    : answers[index]?.selectedOptionIndex !== -1
                    ? 'bg-green/20 text-green border-2 border-green'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {index + 1}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TakeQuiz;