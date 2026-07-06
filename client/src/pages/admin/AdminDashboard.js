import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import axios from 'axios';
import toast from 'react-hot-toast';
import { FiUsers, FiBook, FiCheckSquare, FiMessageSquare, FiUpload, FiCalendar, FiBarChart2, FiFileText, FiEdit2 } from 'react-icons/fi';
import { motion } from 'framer-motion';
import UploadNoteModal from '../../components/admin/UploadNoteModal';
import AddBookModal from '../../components/admin/AddBookModal';
import MaterialManager from '../../components/admin/MaterialManager';
import ScheduleQuizModal from '../../components/admin/ScheduleQuizModal';
import UserProfileDropdown from '../../components/UserProfileDropdown';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [stats, setStats] = useState({
    totalStudents: 0,
    notesUploaded: 0,
    quizzesScheduled: 0,
    totalSubmissions: 0,
    surveysFilled: 0,
    mdcatSurveys: 0,
    mbbsSurveys: 0,
    scheduledQuizzes: []
  });
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showAddBookModal, setShowAddBookModal] = useState(false);
  const [materialRefreshKey, setMaterialRefreshKey] = useState(0);
  const [showQuizModal, setShowQuizModal] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState(null);
  const [loadingEdit, setLoadingEdit] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const handleEditQuiz = async (quiz) => {
    if (quiz.quizStatus === 'closed') return;
    setLoadingEdit(true);
    try {
      const { data } = await axios.get(`/quizzes/${quiz._id}`);
      setEditingQuiz(data.quiz);
      setShowQuizModal(true);
    } catch {
      toast.error('Failed to load quiz for editing');
    } finally {
      setLoadingEdit(false);
    }
  };

  const fetchDashboardStats = async () => {
    try {
      const { data } = await axios.get('/admin/dashboard-stats');
      const s = data.stats || {};
      setStats({
        totalStudents: s.totalStudents || 0,
        notesUploaded: s.notesUploaded || 0,
        quizzesScheduled: s.quizzesScheduled || 0,
        totalSubmissions: s.totalSubmissions || 0,
        surveysFilled: s.totalSurveys || 0,
        mdcatSurveys: s.mdcatSurveys || 0,
        mbbsSurveys: s.mbbsSurveys || 0,
        scheduledQuizzes: s.scheduledQuizzes || []
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const actionCards = [
    {
      title: 'Add Book',
      description: 'Upload PDF with subject assignment',
      icon: <FiUpload className="w-8 h-8" />,
      color: 'from-blue-500 to-blue-600',
      action: () => setShowAddBookModal(true)
    },
    {
      title: 'Upload Notes',
      description: 'Legacy upload (same as Add Book)',
      icon: <FiBook className="w-8 h-8" />,
      color: 'from-indigo-500 to-indigo-600',
      action: () => setShowUploadModal(true)
    },
    {
      title: 'Schedule Quiz',
      description: 'Create and schedule tests',
      icon: <FiCalendar className="w-8 h-8" />,
      color: 'from-purple to-purple-dark',
      action: () => {
        setEditingQuiz(null);
        setShowQuizModal(true);
      }
    },
    {
      title: 'View Results',
      description: 'Check quiz performance',
      icon: <FiBarChart2 className="w-8 h-8" />,
      color: 'from-green to-green-light',
      action: () => navigate('/admin/results')
    },
    {
      title: 'Survey Responses',
      description: 'View student feedback',
      icon: <FiMessageSquare className="w-8 h-8" />,
      color: 'from-amber to-amber-light',
      action: () => navigate('/admin/surveys')
    }
  ];

  const statusColor = (status) => {
    if (status === 'live') return 'bg-green/10 text-green';
    if (status === 'upcoming') return 'bg-blue-100 text-blue-700';
    return 'bg-gray-100 text-gray-600';
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-amber"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <div className="w-10 h-10 bg-gradient-to-br from-amber to-amber-light rounded-xl flex items-center justify-center">
                <span className="text-white font-bold text-lg">MP</span>
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-800">Admin Panel</h1>
                <span className="inline-block px-2 py-1 bg-amber/10 text-amber text-xs font-semibold rounded mt-1">
                  Administrator
                </span>
              </div>
            </div>
            <UserProfileDropdown
              user={user}
              onLogout={() => {
                logout();
                navigate('/admin/login');
              }}
              gradientClass="from-amber to-amber-light"
            />
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white rounded-xl shadow-card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">Total Students</p>
                <p className="text-3xl font-bold text-gray-800 mt-2">{stats.totalStudents}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <FiUsers className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white rounded-xl shadow-card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">Notes Uploaded</p>
                <p className="text-3xl font-bold text-gray-800 mt-2">{stats.notesUploaded}</p>
              </div>
              <div className="w-12 h-12 bg-purple/10 rounded-lg flex items-center justify-center">
                <FiBook className="w-6 h-6 text-purple" />
              </div>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-white rounded-xl shadow-card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">Quizzes Scheduled</p>
                <p className="text-3xl font-bold text-gray-800 mt-2">{stats.quizzesScheduled}</p>
                <p className="text-xs text-gray-500 mt-1">{stats.totalSubmissions} submissions</p>
              </div>
              <div className="w-12 h-12 bg-green/10 rounded-lg flex items-center justify-center">
                <FiCheckSquare className="w-6 h-6 text-green" />
              </div>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="bg-white rounded-xl shadow-card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">Surveys Filled</p>
                <p className="text-3xl font-bold text-gray-800 mt-2">{stats.surveysFilled}</p>
                <p className="text-xs text-gray-500 mt-1">
                  MDCAT: {stats.mdcatSurveys} · MBBS: {stats.mbbsSurveys}
                </p>
              </div>
              <div className="w-12 h-12 bg-amber/10 rounded-lg flex items-center justify-center">
                <FiMessageSquare className="w-6 h-6 text-amber" />
              </div>
            </div>
          </motion.div>
        </div>

        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
            {actionCards.map((card, index) => (
              <motion.div
                key={card.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * index }}
                onClick={card.action}
                className="bg-white rounded-xl shadow-card p-6 cursor-pointer hover:shadow-lg transition-all group"
              >
                <div className={`w-16 h-16 bg-gradient-to-br ${card.color} rounded-xl flex items-center justify-center text-white mb-4 group-hover:scale-110 transition-transform`}>
                  {card.icon}
                </div>
                <h3 className="text-lg font-bold text-gray-800 mb-2">{card.title}</h3>
                <p className="text-sm text-gray-600">{card.description}</p>
              </motion.div>
            ))}
          </div>
        </div>

        <div className="mb-8">
          <MaterialManager refreshKey={materialRefreshKey} />
        </div>

        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-800">Scheduled Quizzes</h2>
            <button
              onClick={() => navigate('/admin/results')}
              className="text-sm text-primary font-semibold hover:underline"
            >
              View all results →
            </button>
          </div>
          <div className="bg-white rounded-xl shadow-card overflow-hidden">
            {stats.scheduledQuizzes.length === 0 ? (
              <div className="text-center py-8">
                <FiFileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No quizzes scheduled yet</p>
                <button
                  onClick={() => {
                    setEditingQuiz(null);
                    setShowQuizModal(true);
                  }}
                  className="mt-3 text-sm text-primary font-semibold hover:underline"
                >
                  Schedule your first quiz
                </button>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {stats.scheduledQuizzes.slice(0, 8).map((quiz) => (
                  <div key={quiz._id} className="flex items-center justify-between px-6 py-4 hover:bg-gray-50">
                    <div>
                      <p className="font-semibold text-gray-800">{quiz.title}</p>
                      <p className="text-sm text-gray-600">
                        {quiz.category.toUpperCase()}
                        {quiz.mbbsYear ? ` · Year ${quiz.mbbsYear}` : ''}
                        {' · '}{quiz.subject}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      {quiz.quizStatus !== 'closed' && (
                        <button
                          type="button"
                          onClick={() => handleEditQuiz(quiz)}
                          disabled={loadingEdit}
                          className="p-2 text-primary hover:bg-primary/10 rounded-lg transition-colors"
                          title="Edit quiz"
                        >
                          <FiEdit2 className="w-4 h-4" />
                        </button>
                      )}
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${statusColor(quiz.quizStatus)}`}>
                        {quiz.quizStatus}
                      </span>
                      <span className="text-sm text-gray-500">
                        {new Date(quiz.scheduledDate).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {showAddBookModal && (
        <AddBookModal
          onClose={() => setShowAddBookModal(false)}
          onSuccess={() => {
            setShowAddBookModal(false);
            setMaterialRefreshKey((k) => k + 1);
            fetchDashboardStats();
          }}
        />
      )}

      {showUploadModal && (
        <UploadNoteModal
          onClose={() => setShowUploadModal(false)}
          onSuccess={() => {
            setShowUploadModal(false);
            setMaterialRefreshKey((k) => k + 1);
            fetchDashboardStats();
          }}
        />
      )}

      {showQuizModal && (
        <ScheduleQuizModal
          quizToEdit={editingQuiz}
          onClose={() => {
            setShowQuizModal(false);
            setEditingQuiz(null);
          }}
          onSuccess={() => {
            setShowQuizModal(false);
            setEditingQuiz(null);
            fetchDashboardStats();
          }}
        />
      )}
    </div>
  );
};

export default AdminDashboard;
