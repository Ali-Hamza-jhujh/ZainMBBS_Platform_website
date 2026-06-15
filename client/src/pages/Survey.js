import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import toast from 'react-hot-toast';
import { FiCheckCircle, FiSmile, FiMeh, FiFrown, FiThumbsUp } from 'react-icons/fi';
import { motion } from 'framer-motion';

const Survey = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [canSubmit, setCanSubmit] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    satisfaction: '',
    subjectFeedback: [],
    suggestions: ''
  });

  const satisfactionLevels = [
    { value: 'Very satisfied', label: 'Very Satisfied', icon: <FiSmile />, color: 'from-green to-green-light' },
    { value: 'Satisfied', label: 'Satisfied', icon: <FiThumbsUp />, color: 'from-blue-500 to-blue-600' },
    { value: 'Neutral', label: 'Neutral', icon: <FiMeh />, color: 'from-amber to-amber-light' },
    { value: 'Unsatisfied', label: 'Unsatisfied', icon: <FiFrown />, color: 'from-danger to-danger-light' }
  ];

  const subjects = [
    'Biology',
    'Chemistry',
    'Physics',
    'English',
    'Anatomy',
    'Physiology',
    'Biochemistry',
    'Pathology',
    'Pharmacology',
    'Microbiology'
  ];

  useEffect(() => {
    checkEligibility();
  }, []);

  const checkEligibility = async () => {
    try {
      const { data } = await axios.get('/survey/check');
      setCanSubmit(data.canSubmit);
      if (!data.canSubmit) {
        setSubmitted(true);
      }
      setLoading(false);
    } catch (error) {
      console.error('Error checking eligibility:', error);
      setLoading(false);
    }
  };

  const handleSatisfactionSelect = (value) => {
    setFormData({ ...formData, satisfaction: value });
  };

  const handleSubjectToggle = (subject) => {
    const currentSubjects = [...formData.subjectFeedback];
    const index = currentSubjects.indexOf(subject);
    
    if (index > -1) {
      currentSubjects.splice(index, 1);
    } else {
      currentSubjects.push(subject);
    }
    
    setFormData({ ...formData, subjectFeedback: currentSubjects });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.satisfaction) {
      toast.error('Please select your satisfaction level');
      return;
    }

    try {
      const { data } = await axios.post('/survey/submit', formData);
      toast.success(data.message);
      setSubmitted(true);
      setCanSubmit(false);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit survey');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 text-center"
        >
          <div className="w-20 h-20 bg-green/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <FiCheckCircle className="w-12 h-12 text-green" />
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Thank You!</h2>
          <p className="text-gray-600 mb-6">
            Your feedback has been submitted successfully. You can submit another survey next month.
          </p>
          <button
            onClick={() => navigate(user.role === 'mdcat' ? '/mdcat/dashboard' : '/mbbs/dashboard')}
            className="px-8 py-3 bg-gradient-to-r from-primary to-primary-dark text-white rounded-xl font-semibold hover:shadow-lg transition-all"
          >
            Back to Dashboard
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Student Survey</h1>
            <p className="text-gray-600">Help us improve - takes 2 minutes</p>
          </motion.div>
        </div>

        {/* Survey Form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-2xl shadow-card p-8"
        >
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Question 1: Satisfaction */}
            <div>
              <label className="block text-lg font-bold text-gray-800 mb-4">
                1. How satisfied are you with the study material?
              </label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {satisfactionLevels.map((level) => (
                  <motion.button
                    key={level.value}
                    type="button"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleSatisfactionSelect(level.value)}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      formData.satisfaction === level.value
                        ? `border-transparent bg-gradient-to-br ${level.color} text-white shadow-lg`
                        : 'border-gray-200 hover:border-gray-300 text-gray-700'
                    }`}
                  >
                    <div className="text-3xl mb-2">{level.icon}</div>
                    <div className="text-sm font-semibold">{level.label}</div>
                  </motion.button>
                ))}
              </div>
            </div>

            {/* Question 2: Subject Feedback */}
            <div>
              <label className="block text-lg font-bold text-gray-800 mb-4">
                2. Which subject needs more notes?
                <span className="text-sm font-normal text-gray-600 ml-2">(Select all that apply)</span>
              </label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {subjects.map((subject) => (
                  <motion.button
                    key={subject}
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleSubjectToggle(subject)}
                    className={`p-3 rounded-lg border-2 transition-all text-left ${
                      formData.subjectFeedback.includes(subject)
                        ? 'border-primary bg-primary/5 text-primary font-semibold'
                        : 'border-gray-200 hover:border-gray-300 text-gray-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span>{subject}</span>
                      {formData.subjectFeedback.includes(subject) && (
                        <FiCheckCircle className="w-5 h-5" />
                      )}
                    </div>
                  </motion.button>
                ))}
              </div>
            </div>

            {/* Question 3: Suggestions */}
            <div>
              <label className="block text-lg font-bold text-gray-800 mb-4">
                3. Any suggestions or feedback?
                <span className="text-sm font-normal text-gray-600 ml-2">(Optional)</span>
              </label>
              <textarea
                value={formData.suggestions}
                onChange={(e) => setFormData({ ...formData, suggestions: e.target.value })}
                rows="4"
                maxLength="1000"
                placeholder="Share your thoughts, suggestions, or any issues you've encountered..."
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none resize-none"
              />
              <p className="text-sm text-gray-500 mt-2">
                {formData.suggestions.length}/1000 characters
              </p>
            </div>

            {/* Submit Button */}
            <div className="pt-4">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                className="w-full py-4 bg-gradient-to-r from-primary to-purple text-white rounded-xl font-bold text-lg shadow-lg hover:shadow-xl transition-all"
              >
                Submit Survey
              </motion.button>
            </div>
          </form>
        </motion.div>

        {/* Info Box */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mt-6 bg-blue-50 border border-blue-200 rounded-xl p-4"
        >
          <p className="text-sm text-blue-800">
            📝 <strong>Note:</strong> You can submit one survey per month. Your feedback helps us improve the platform for all students.
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default Survey;