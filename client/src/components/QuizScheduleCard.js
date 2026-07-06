import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FiCalendar, FiClock, FiLock, FiCheckCircle, FiZap } from 'react-icons/fi';
import { formatDateTime } from '../utils/helpers';

const QuizScheduleCard = ({ quiz, accent = 'primary' }) => {
  const navigate = useNavigate();

  const accentClasses = {
    primary: {
      badge: 'bg-primary/10 text-primary border-primary/20',
      button: 'bg-gradient-to-r from-primary to-purple hover:from-primary-dark hover:to-purple-dark shadow-lg shadow-primary/25',
      live: 'bg-gradient-to-r from-green to-green-light text-white',
      ring: 'ring-primary/20',
      border: 'border-l-primary',
      glow: 'from-primary/5 to-purple/5'
    },
    purple: {
      badge: 'bg-purple/10 text-purple border-purple/20',
      button: 'bg-gradient-to-r from-purple to-purple-dark hover:from-purple-dark hover:to-purple shadow-lg shadow-purple/25',
      live: 'bg-gradient-to-r from-green to-green-light text-white',
      ring: 'ring-purple/20',
      border: 'border-l-purple',
      glow: 'from-purple/5 to-primary/5'
    }
  };

  const colors = accentClasses[accent] || accentClasses.primary;
  const status = quiz.quizStatus || 'upcoming';
  const attempted = quiz.attempted === true;

  const handleAction = () => {
    if (status === 'live' && !attempted) {
      navigate(`/quiz/${quiz._id}`);
    } else if (attempted && status !== 'closed') {
      navigate(`/quiz/${quiz._id}/submitted`);
    } else if (status === 'closed') {
      navigate(`/quiz/${quiz._id}/result`);
    }
  };

  let statusLabel;
  if (attempted && status === 'live') {
    statusLabel = { text: 'Submitted', className: 'bg-green/10 text-green border-green/20', pulse: false };
  } else if (status === 'upcoming') {
    statusLabel = { text: 'Scheduled', className: colors.badge, pulse: false };
  } else if (status === 'live') {
    statusLabel = { text: 'Live Now', className: colors.live, pulse: true };
  } else {
    statusLabel = { text: 'Completed', className: 'bg-gray-100 text-gray-600 border-gray-200', pulse: false };
  }

  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-card transition-all duration-300 hover:shadow-soft hover:-translate-y-0.5 border-l-4 ${colors.border}`}
    >
      <div className={`absolute inset-0 bg-gradient-to-br ${colors.glow} opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none`} />

      <div className="relative p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${statusLabel.className} ${statusLabel.pulse ? 'animate-pulse' : ''}`}
            >
              {statusLabel.pulse && <FiZap className="w-3 h-3" />}
              {statusLabel.text}
            </span>
            <span className="text-xs font-medium text-gray-500 bg-gray-50 px-2.5 py-1 rounded-full">
              {quiz.subject}
            </span>
          </div>

          <h3 className="text-xl font-bold text-gray-900 tracking-tight">{quiz.title}</h3>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-3 text-sm text-gray-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-7 h-7 rounded-lg bg-primary/5 flex items-center justify-center">
                <FiCalendar className="w-3.5 h-3.5 text-primary" />
              </span>
              {formatDateTime(quiz.scheduledDate)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-7 h-7 rounded-lg bg-purple/5 flex items-center justify-center">
                <FiClock className="w-3.5 h-3.5 text-purple" />
              </span>
              {quiz.durationMinutes} min · {quiz.questions?.length || '—'} questions
            </span>
          </div>

          {status === 'upcoming' && (
            <p className="text-sm text-amber-700 mt-3 flex items-center gap-1.5 bg-amber-50 inline-flex px-3 py-1.5 rounded-lg">
              <FiLock className="w-4 h-4 shrink-0" />
              Opens at the scheduled date and time
            </p>
          )}
          {attempted && status === 'live' && (
            <p className="text-sm text-green-700 mt-3 flex items-center gap-1.5 bg-green/5 inline-flex px-3 py-1.5 rounded-lg">
              <FiCheckCircle className="w-4 h-4 shrink-0" />
              Submitted — results when window closes
              {quiz.windowEnd && ` (${formatDateTime(quiz.windowEnd)})`}
            </p>
          )}
          {status === 'closed' && !attempted && (
            <p className="text-sm text-gray-500 mt-3">Quiz window has closed</p>
          )}
        </div>

        <div className="flex-shrink-0">
          {status === 'live' && !attempted && (
            <button
              onClick={handleAction}
              className={`px-7 py-3 ${colors.button} text-white rounded-xl font-bold transition-all transform hover:scale-[1.02]`}
            >
              Start Quiz →
            </button>
          )}
          {status === 'live' && attempted && (
            <button
              disabled
              className="px-7 py-3 bg-green/10 text-green rounded-xl font-bold cursor-default ring-2 ring-green/20"
            >
              Submitted ✓
            </button>
          )}
          {status === 'upcoming' && (
            <button
              disabled
              className="px-7 py-3 bg-gray-50 text-gray-400 rounded-xl font-semibold cursor-not-allowed border border-gray-100"
            >
              Not Yet Open
            </button>
          )}
          {status === 'closed' && attempted && (
            <button
              onClick={handleAction}
              className="px-7 py-3 border-2 border-gray-200 text-gray-800 rounded-xl font-bold hover:bg-gray-50 hover:border-primary/30 transition-all"
            >
              View Result
            </button>
          )}
          {status === 'closed' && !attempted && (
            <button
              disabled
              className="px-7 py-3 bg-gray-50 text-gray-400 rounded-xl font-semibold cursor-not-allowed"
            >
              Missed
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default QuizScheduleCard;
