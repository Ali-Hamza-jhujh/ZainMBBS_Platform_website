import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { FiX, FiPlus, FiTrash2, FiUpload } from 'react-icons/fi';
import { motion } from 'framer-motion';
import { parseBulkMcqs, BULK_MCQ_EXAMPLE } from '../../utils/mcqParser';
import { toLocalDateTimeInput } from '../../utils/helpers';

const ScheduleQuizModal = ({ onClose, onSuccess, quizToEdit = null }) => {
  const isEdit = Boolean(quizToEdit?._id);
  const [formData, setFormData] = useState({
    title: quizToEdit?.title || '',
    subject: quizToEdit?.subject || '',
    category: quizToEdit?.category || 'mdcat',
    mbbsYear: quizToEdit?.mbbsYear ? String(quizToEdit.mbbsYear) : '',
    scheduledDate: quizToEdit?.scheduledDate
      ? toLocalDateTimeInput(quizToEdit.scheduledDate)
      : '',
    durationMinutes: quizToEdit?.durationMinutes || 30,
    instructions: quizToEdit?.instructions || ''
  });
  const [subjects, setSubjects] = useState([]);
  const [loadingSubjects, setLoadingSubjects] = useState(false);
  const [questions, setQuestions] = useState(
    quizToEdit?.questions?.length
      ? quizToEdit.questions.map((q) => ({
          questionText: q.questionText || '',
          options: q.options || ['', '', '', ''],
          correctAnswerIndex: q.correctAnswerIndex ?? 0
        }))
      : [
          {
            questionText: '',
            options: ['', '', '', ''],
            correctAnswerIndex: 0
          }
        ]
  );
  const [submitting, setSubmitting] = useState(false);
  const [importMode, setImportMode] = useState('manual');
  const [bulkText, setBulkText] = useState('');

  useEffect(() => {
    fetchSubjects();
  }, [formData.category, formData.mbbsYear]);

  const fetchSubjects = async () => {
    if (formData.category === 'mbbs' && !formData.mbbsYear) {
      setSubjects([]);
      return;
    }

    setLoadingSubjects(true);
    try {
      const params = { category: formData.category };
      if (formData.category === 'mbbs') {
        params.mbbsYear = formData.mbbsYear;
      }
      const { data } = await axios.get('/subjects', { params });
      setSubjects(data.subjects || []);
    } catch (error) {
      toast.error('Failed to load subjects');
    } finally {
      setLoadingSubjects(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleQuestionChange = (index, field, value) => {
    const newQuestions = [...questions];
    newQuestions[index][field] = value;
    setQuestions(newQuestions);
  };

  const handleOptionChange = (qIndex, oIndex, value) => {
    const newQuestions = [...questions];
    newQuestions[qIndex].options[oIndex] = value;
    setQuestions(newQuestions);
  };

  const addQuestion = () => {
    setQuestions([
      ...questions,
      {
        questionText: '',
        options: ['', '', '', ''],
        correctAnswerIndex: 0
      }
    ]);
  };

  const removeQuestion = (index) => {
    if (questions.length > 1) {
      const newQuestions = questions.filter((_, i) => i !== index);
      setQuestions(newQuestions);
    }
  };

  const handleBulkImport = () => {
    try {
      const parsed = parseBulkMcqs(bulkText);
      setQuestions(parsed);
      setImportMode('manual');
      toast.success(`Imported ${parsed.length} questions`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validation
    if (formData.category === 'mbbs' && !formData.mbbsYear) {
      toast.error('Please select MBBS year');
      return;
    }

    // Validate questions
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.questionText.trim()) {
        toast.error(`Question ${i + 1}: Please enter question text`);
        return;
      }
      for (let j = 0; j < 4; j++) {
        if (!q.options[j].trim()) {
          toast.error(`Question ${i + 1}: Please fill all 4 options`);
          return;
        }
      }
    }

    setSubmitting(true);

    try {
      const quizData = {
        ...formData,
        questions,
        durationMinutes: parseInt(formData.durationMinutes),
        scheduledDate: new Date(formData.scheduledDate).toISOString()
      };

      if (formData.category === 'mbbs') {
        quizData.mbbsYear = parseInt(formData.mbbsYear);
      }

      if (isEdit) {
        const { data } = await axios.put(`/quizzes/${quizToEdit._id}`, quizData);
        toast.success(data.message || 'Quiz updated successfully');
      } else {
        const { data } = await axios.post('/quizzes', quizData);
        toast.success(data.message);
      }
      onSuccess();
    } catch (error) {
      console.error(isEdit ? 'Update quiz error:' : 'Create quiz error:', error);
       const message =
    error.response?.data?.errors?.[0]?.message ||
    error.response?.data?.message ||
    'Failed to create quiz';
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const renderManualQuestions = () => (
    <div className="space-y-6">
      {questions.map((question, qIndex) => (
        <div key={qIndex} className="border-2 border-gray-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-semibold text-gray-800">Question {qIndex + 1}</h4>
            {questions.length > 1 && (
              <button
                type="button"
                onClick={() => removeQuestion(qIndex)}
                className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              >
                <FiTrash2 className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Question Text *</label>
              <textarea
                value={question.questionText}
                onChange={(e) => handleQuestionChange(qIndex, 'questionText', e.target.value)}
                required
                rows="2"
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none resize-none"
                placeholder="Enter question"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {question.options.map((option, oIndex) => (
                <div key={oIndex}>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Option {String.fromCharCode(65 + oIndex)} *
                  </label>
                  <input
                    type="text"
                    value={option}
                    onChange={(e) => handleOptionChange(qIndex, oIndex, e.target.value)}
                    required
                    className="w-full px-4 py-2 border-2 border-gray-200 rounded-lg focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none"
                    placeholder={`Option ${String.fromCharCode(65 + oIndex)}`}
                  />
                </div>
              ))}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Correct Answer *</label>
              <select
                value={question.correctAnswerIndex}
                onChange={(e) => handleQuestionChange(qIndex, 'correctAnswerIndex', parseInt(e.target.value))}
                className="w-full px-4 py-2 border-2 border-gray-200 rounded-lg focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none bg-white"
              >
                <option value={0}>Option A</option>
                <option value={1}>Option B</option>
                <option value={2}>Option C</option>
                <option value={3}>Option D</option>
              </select>
            </div>
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b sticky top-0 bg-white z-10">
          <h2 className="text-2xl font-bold text-gray-800">{isEdit ? 'Edit Quiz' : 'Schedule Quiz'}</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <FiX className="w-6 h-6" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Quiz Title *</label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none"
                placeholder="Enter quiz title"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Subject *</label>
              <select
                name="subject"
                value={formData.subject}
                onChange={handleChange}
                required
                disabled={loadingSubjects || (formData.category === 'mbbs' && !formData.mbbsYear)}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none bg-white disabled:bg-gray-50 disabled:text-gray-500"
              >
                <option value="">
                  {loadingSubjects
                    ? 'Loading subjects...'
                    : formData.category === 'mbbs' && !formData.mbbsYear
                    ? 'Select MBBS year first'
                    : subjects.length === 0
                    ? 'No subjects — add books first'
                    : 'Select subject'}
                </option>
                {subjects.map((s) => (
                  <option key={s._id || s.name} value={s.name || s.subject}>
                    {s.name || s.subject} ({s.count || 0} books)
                  </option>
                ))}
              </select>
              <p className="text-xs text-gray-500 mt-1">
                Subjects are loaded from uploaded books in Resource Manager
              </p>
            </div>
          </div>

          {/* Category */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Category *</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFormData({ ...formData, category: 'mdcat', mbbsYear: '', subject: '' })}
                className={`p-3 rounded-xl border-2 transition-all ${
                  formData.category === 'mdcat'
                    ? 'border-primary bg-primary text-white'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                MDCAT
              </button>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, category: 'mbbs', subject: '' })}
                className={`p-3 rounded-xl border-2 transition-all ${
                  formData.category === 'mbbs'
                    ? 'border-purple bg-purple text-white'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                MBBS
              </button>
            </div>
          </div>

          {/* MBBS Year */}
          {formData.category === 'mbbs' && (
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">MBBS Year *</label>
              <select
                name="mbbsYear"
                value={formData.mbbsYear}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-purple focus:ring-2 focus:ring-purple/20 transition-all outline-none bg-white"
              >
                <option value="">Select year...</option>
                <option value="1">1st Year</option>
                <option value="2">2nd Year</option>
                <option value="3">3rd Year</option>
                <option value="4">4th Year</option>
                <option value="5">5th Year</option>
              </select>
            </div>
          )}

          {/* Schedule & Duration */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Scheduled Date & Time *</label>
              <input
                type="datetime-local"
                name="scheduledDate"
                value={formData.scheduledDate}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Duration (minutes) *</label>
              <input
                type="number"
                name="durationMinutes"
                value={formData.durationMinutes}
                onChange={handleChange}
                required
                min="5"
                max="180"
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none"
              />
            </div>
          </div>

          {/* Instructions */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Instructions (Optional)</label>
            <textarea
              name="instructions"
              value={formData.instructions}
              onChange={handleChange}
              rows="2"
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none resize-none"
              placeholder="Any special instructions for students"
            />
          </div>

          {/* Questions */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-800">Questions ({questions.length})</h3>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setImportMode(importMode === 'bulk' ? 'manual' : 'bulk')}
                  className="flex items-center space-x-2 px-4 py-2 border-2 border-primary text-primary rounded-lg hover:bg-primary/5 transition-colors text-sm font-semibold"
                >
                  <FiUpload className="w-4 h-4" />
                  <span>{importMode === 'bulk' ? 'Manual Entry' : 'Bulk Import'}</span>
                </button>
                <button
                  type="button"
                  onClick={addQuestion}
                  className="flex items-center space-x-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors text-sm"
                >
                  <FiPlus className="w-4 h-4" />
                  <span>Add Question</span>
                </button>
              </div>
            </div>

            {importMode === 'bulk' && (
              <div className="mb-6 border-2 border-dashed border-gray-200 rounded-xl p-5 bg-gray-50">
                <p className="text-sm text-gray-600 mb-3">
                  Paste MCQs below — one block per question with Q, A–D options, and Answer. Or CSV: Question, A, B, C, D, Correct.
                </p>
                <textarea
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  rows={10}
                  placeholder={BULK_MCQ_EXAMPLE}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg font-mono text-sm focus:border-primary outline-none resize-y"
                />
                <button
                  type="button"
                  onClick={handleBulkImport}
                  className="mt-3 px-5 py-2 bg-purple text-white rounded-lg font-semibold hover:bg-purple-dark text-sm"
                >
                  Import into quiz
                </button>
              </div>
            )}

            {importMode === 'manual' && renderManualQuestions()}
          </div>

          {/* Submit Buttons */}
          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 border-2 border-gray-200 rounded-xl font-semibold text-gray-700 hover:bg-gray-50 transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 px-6 py-3 bg-gradient-to-r from-purple to-purple-dark text-white rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white mr-2"></div>
                  Creating...
                </div>
              ) : (
                isEdit ? 'Save Changes' : 'Schedule Quiz'
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

export default ScheduleQuizModal;