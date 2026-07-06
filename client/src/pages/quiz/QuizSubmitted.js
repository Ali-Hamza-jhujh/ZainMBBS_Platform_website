import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { FiClock, FiCheckCircle, FiCalendar } from 'react-icons/fi';
import { formatDateTime } from '../../utils/helpers';

const QuizSubmitted = () => {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchInfo = async () => {
      try {
        await axios.get(`/quizzes/${quizId}/result`);
        navigate(`/quiz/${quizId}/result`, { replace: true });
        return;
      } catch (error) {
        if (error.response?.status === 403) {
          setInfo({
            message: error.response.data.message,
            windowEnd: error.response.data.windowEnd,
            windowStart: error.response.data.windowStart
          });
        }
      } finally {
        setLoading(false);
      }
    };
    fetchInfo();
  }, [quizId, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-card max-w-lg w-full p-8 text-center">
        <div className="w-16 h-16 bg-green/10 rounded-full flex items-center justify-center mx-auto mb-4">
          <FiCheckCircle className="w-8 h-8 text-green" />
        </div>
        <h1 className="text-xl font-bold text-gray-800 mb-2">Quiz Submitted</h1>
        <p className="text-gray-600 mb-6">
          {info?.message || 'Your answers have been recorded. Results and leaderboard will be available when the quiz window closes.'}
        </p>
        {info?.windowEnd && (
          <div className="bg-gray-50 rounded-xl p-4 text-sm text-gray-700 mb-6 space-y-2 text-left">
            <p className="flex items-center gap-2">
              <FiClock className="w-4 h-4 text-amber" />
              <span><strong>Results available after:</strong> {formatDateTime(info.windowEnd)}</span>
            </p>
            {info.windowStart && (
              <p className="flex items-center gap-2">
                <FiCalendar className="w-4 h-4 text-gray-400" />
                <span>Window closes at {formatDateTime(info.windowEnd)}</span>
              </p>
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
};

export default QuizSubmitted;
