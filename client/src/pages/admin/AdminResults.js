import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import {
  FiArrowLeft,
  FiEdit2,
  FiTrash2,
  FiChevronDown,
  FiChevronRight,
  FiAward,
  FiUsers,
  FiCalendar
} from 'react-icons/fi';

const MBBS_YEARS = [1, 2, 3, 4, 5];

const AdminResults = () => {
  const navigate = useNavigate();
  const [category, setCategory] = useState('mdcat');
  const [mbbsYear, setMbbsYear] = useState(1);
  const [results, setResults] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [expandedQuiz, setExpandedQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editModal, setEditModal] = useState(null);
  const [editForm, setEditForm] = useState({ score: 0, correctAnswers: 0, wrongAnswers: 0, isPassed: false });

  useEffect(() => {
    fetchData();
  }, [category, mbbsYear]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = { category };
      if (category === 'mbbs') params.mbbsYear = mbbsYear;

      const [resultsRes, quizzesRes] = await Promise.all([
        axios.get('/admin/results', { params }),
        axios.get('/quizzes', { params: { ...params, limit: 100 } })
      ]);

      setResults(resultsRes.data.results || []);
      setQuizzes(quizzesRes.data.quizzes || []);
    } catch (error) {
      toast.error('Failed to load results');
    } finally {
      setLoading(false);
    }
  };

  const getResultsForQuiz = (quizId) =>
    results.filter((r) => r.quizId?._id === quizId || r.quizId === quizId);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this quiz result permanently?')) return;
    try {
      await axios.delete(`/admin/results/${id}`);
      toast.success('Result deleted');
      fetchData();
    } catch {
      toast.error('Failed to delete result');
    }
  };

  const openEdit = (result) => {
    setEditForm({
      score: result.score,
      correctAnswers: result.correctAnswers,
      wrongAnswers: result.wrongAnswers,
      isPassed: result.isPassed
    });
    setEditModal(result);
  };

  const handleSaveEdit = async () => {
    try {
      await axios.put(`/admin/results/${editModal._id}`, editForm);
      toast.success('Result updated');
      setEditModal(null);
      fetchData();
    } catch {
      toast.error('Failed to update result');
    }
  };

  const handleDeleteQuiz = async (quizId) => {
    if (!window.confirm('Delete this quiz and all its results?')) return;
    try {
      await axios.delete(`/quizzes/${quizId}`);
      toast.success('Quiz deleted');
      fetchData();
    } catch {
      toast.error('Failed to delete quiz');
    }
  };

  const statusBadge = (status) => {
    const colors = {
      upcoming: 'bg-blue-100 text-blue-700',
      live: 'bg-green-100 text-green-700',
      closed: 'bg-gray-100 text-gray-700'
    };
    return (
      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${colors[status] || colors.closed}`}>
        {status}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-amber" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <button
            onClick={() => navigate('/admin/dashboard')}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-800 mb-3"
          >
            <FiArrowLeft /> Back to Dashboard
          </button>
          <h1 className="text-2xl font-bold text-gray-800">Quiz Results Management</h1>
          <p className="text-gray-600 mt-1">View, edit, and delete student quiz results by category</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Category Tabs */}
        <div className="flex flex-wrap gap-3 mb-6">
          <button
            onClick={() => setCategory('mdcat')}
            className={`px-6 py-2.5 rounded-xl font-semibold transition-all ${
              category === 'mdcat'
                ? 'bg-primary text-white shadow-md'
                : 'bg-white text-gray-700 border border-gray-200 hover:border-primary'
            }`}
          >
            MDCAT Students
          </button>
          <button
            onClick={() => setCategory('mbbs')}
            className={`px-6 py-2.5 rounded-xl font-semibold transition-all ${
              category === 'mbbs'
                ? 'bg-purple text-white shadow-md'
                : 'bg-white text-gray-700 border border-gray-200 hover:border-purple'
            }`}
          >
            MBBS Students
          </button>
        </div>

        {/* MBBS Year Sub-tabs */}
        {category === 'mbbs' && (
          <div className="flex flex-wrap gap-2 mb-6">
            {MBBS_YEARS.map((year) => (
              <button
                key={year}
                onClick={() => setMbbsYear(year)}
                className={`px-4 py-2 rounded-lg font-medium transition-all ${
                  mbbsYear === year
                    ? 'bg-purple text-white'
                    : 'bg-white text-gray-600 border border-gray-200 hover:border-purple'
                }`}
              >
                Year {year}
              </button>
            ))}
          </div>
        )}

        {/* Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-xl shadow-card p-5 flex items-center gap-4">
            <div className="w-12 h-12 bg-amber/10 rounded-lg flex items-center justify-center">
              <FiCalendar className="w-6 h-6 text-amber" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Scheduled Quizzes</p>
              <p className="text-2xl font-bold text-gray-800">{quizzes.length}</p>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-card p-5 flex items-center gap-4">
            <div className="w-12 h-12 bg-green/10 rounded-lg flex items-center justify-center">
              <FiAward className="w-6 h-6 text-green" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Total Submissions</p>
              <p className="text-2xl font-bold text-gray-800">{results.length}</p>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-card p-5 flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <FiUsers className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Unique Students</p>
              <p className="text-2xl font-bold text-gray-800">
                {new Set(results.map((r) => r.userId?._id)).size}
              </p>
            </div>
          </div>
        </div>

        {/* Quiz List with Results */}
        <div className="space-y-4">
          {quizzes.length === 0 ? (
            <div className="bg-white rounded-xl shadow-card p-12 text-center">
              <p className="text-gray-600">No quizzes scheduled for this category yet.</p>
            </div>
          ) : (
            quizzes.map((quiz) => {
              const quizResults = getResultsForQuiz(quiz._id);
              const isExpanded = expandedQuiz === quiz._id;

              return (
                <motion.div
                  key={quiz._id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white rounded-xl shadow-card overflow-hidden"
                >
                  <div
                    className="flex items-center justify-between p-5 cursor-pointer hover:bg-gray-50 transition-colors"
                    onClick={() => setExpandedQuiz(isExpanded ? null : quiz._id)}
                  >
                    <div className="flex items-center gap-4">
                      {isExpanded ? (
                        <FiChevronDown className="w-5 h-5 text-gray-400" />
                      ) : (
                        <FiChevronRight className="w-5 h-5 text-gray-400" />
                      )}
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-bold text-gray-800">{quiz.title}</h3>
                          {statusBadge(quiz.quizStatus)}
                        </div>
                        <p className="text-sm text-gray-600">
                          {quiz.subject}
                          {quiz.mbbsYear ? ` · Year ${quiz.mbbsYear}` : ''}
                          {' · '}
                          {new Date(quiz.scheduledDate).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-sm font-semibold text-primary">
                        {quizResults.length} submission{quizResults.length !== 1 ? 's' : ''}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteQuiz(quiz._id);
                        }}
                        className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                        title="Delete quiz"
                      >
                        <FiTrash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-gray-100">
                      {quizResults.length === 0 ? (
                        <p className="p-5 text-gray-500 text-sm">No submissions yet.</p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full">
                            <thead className="bg-gray-50">
                              <tr>
                                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Student</th>
                                <th className="px-5 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Score</th>
                                <th className="px-5 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Correct</th>
                                <th className="px-5 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Wrong</th>
                                <th className="px-5 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Rank</th>
                                <th className="px-5 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                              {quizResults
                                .sort((a, b) => (a.rank || 999) - (b.rank || 999))
                                .map((result) => (
                                  <tr key={result._id} className="hover:bg-gray-50">
                                    <td className="px-5 py-3">
                                      <p className="font-medium text-gray-800">{result.userId?.name}</p>
                                      <p className="text-xs text-gray-500">{result.userId?.email}</p>
                                    </td>
                                    <td className="px-5 py-3 text-center">
                                      <span className={`font-bold ${result.score >= 60 ? 'text-green' : 'text-danger'}`}>
                                        {result.score}%
                                      </span>
                                    </td>
                                    <td className="px-5 py-3 text-center text-green font-medium">{result.correctAnswers}</td>
                                    <td className="px-5 py-3 text-center text-danger font-medium">{result.wrongAnswers}</td>
                                    <td className="px-5 py-3 text-center font-semibold">#{result.rank || '-'}</td>
                                    <td className="px-5 py-3 text-center">
                                      <div className="flex items-center justify-center gap-2">
                                        <button
                                          onClick={() => openEdit(result)}
                                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"
                                        >
                                          <FiEdit2 className="w-4 h-4" />
                                        </button>
                                        <button
                                          onClick={() => handleDelete(result._id)}
                                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                                        >
                                          <FiTrash2 className="w-4 h-4" />
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              );
            })
          )}
        </div>
      </div>

      {/* Edit Modal */}
      {editModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-bold text-gray-800 mb-4">Edit Result — {editModal.userId?.name}</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Score (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={editForm.score}
                  onChange={(e) => setEditForm({ ...editForm, score: parseInt(e.target.value) || 0 })}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Correct</label>
                  <input
                    type="number"
                    min="0"
                    value={editForm.correctAnswers}
                    onChange={(e) => setEditForm({ ...editForm, correctAnswers: parseInt(e.target.value) || 0 })}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Wrong</label>
                  <input
                    type="number"
                    min="0"
                    value={editForm.wrongAnswers}
                    onChange={(e) => setEditForm({ ...editForm, wrongAnswers: parseInt(e.target.value) || 0 })}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editForm.isPassed}
                  onChange={(e) => setEditForm({ ...editForm, isPassed: e.target.checked })}
                  className="rounded"
                />
                <span className="text-sm text-gray-700">Passed</span>
              </label>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setEditModal(null)}
                className="flex-1 px-4 py-2 border border-gray-200 rounded-lg font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEdit}
                className="flex-1 px-4 py-2 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminResults;
