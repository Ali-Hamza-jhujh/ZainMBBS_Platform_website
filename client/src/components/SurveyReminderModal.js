import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FiX, FiClipboard, FiArrowRight } from 'react-icons/fi';

const SurveyReminderModal = ({ open, onClose, surveyInfo }) => {
  const navigate = useNavigate();

  if (!open || !surveyInfo?.showReminder) return null;

  const { config, month, year, daysLeft } = surveyInfo;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 20 }}
            transition={{ type: 'spring', damping: 22, stiffness: 280 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-primary via-purple to-amber" />

            <button
              type="button"
              onClick={onClose}
              className="absolute right-4 top-4 rounded-full p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
              aria-label="Dismiss"
            >
              <FiX className="h-5 w-5" />
            </button>

            <div className="px-8 pb-8 pt-10 text-center">
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/10 to-purple/10">
                <FiClipboard className="h-8 w-8 text-primary" />
              </div>

              <p className="mb-1 text-xs font-bold uppercase tracking-wider text-primary">
                MedPrep Pakistan
              </p>
              <h2 className="mb-2 text-xl font-bold text-gray-900">
                Your survey is waiting for you
              </h2>
              <p className="mb-4 text-sm leading-relaxed text-gray-600">
                {config?.title || `${month} ${year} Student Feedback`} is live.
                Share your experience with our notes, books, and quizzes — it only takes about 2 minutes.
              </p>

              <div className="mb-6 flex justify-center gap-3 text-3xl">
                <span title="Very satisfied">😍</span>
                <span title="Satisfied">🙂</span>
                <span title="Neutral">😐</span>
                <span title="Unsatisfied">😞</span>
              </div>

              {daysLeft > 0 && (
                <p className="mb-6 text-xs font-medium text-amber-700">
                  {daysLeft} day{daysLeft === 1 ? '' : 's'} left this month
                </p>
              )}

              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/survey');
                }}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-purple px-6 py-3.5 font-bold text-white shadow-lg transition-all hover:shadow-xl"
              >
                Complete Survey
                <FiArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onClose}
                className="mt-3 w-full py-2 text-sm font-medium text-gray-500 hover:text-gray-700"
              >
                Remind me later
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default SurveyReminderModal;
