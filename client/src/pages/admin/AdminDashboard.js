import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import axios from 'axios';
import { FiUsers, FiBook, FiCheckSquare, FiMessageSquare, FiUpload, FiCalendar, FiBarChart2, FiFileText, FiLogOut } from 'react-icons/fi';
import { motion } from 'framer-motion';
import UploadNoteModal from '../../components/admin/UploadNoteModal';
import ScheduleQuizModal from '../../components/admin/ScheduleQuizModal';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [stats, setStats] = useState({
    totalStudents: 0,
    notesUploaded: 0,
    quizzesDone: 0,
    surveysFilled: 0
  });
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showQuizModal, setShowQuizModal] = useState(false);
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      // Fetch various stats
      const [usersRes, notesRes, surveysRes] = await Promise.all([
        axios.get('/admin/users/count'),
        axios.get('/notes?limit=1'),
        axios.get('/survey/stats')
      ]);

      setStats({
        totalStudents: usersRes.data.count || 0,
        notesUploaded: notesRes.data.count || 0,
        quizzesDone: 0, // Will be calculated from quiz results
        surveysFilled: surveysRes.data.stats?.totalSurveys || 0
      });

      setLoading(false);
    } catch (error) {
      console.error('Error fetching stats:', error);
      // Set default values on error
      setStats({
        totalStudents: 0,
        notesUploaded: 0,
        quizzesDone: 0,
        surveysFilled: 0
      });
      setLoading(false);
    }
  };

  const actionCards = [
    {
      title: 'Upload Notes',
      description: 'Add new study materials',
      icon: <FiUpload className="w-8 h-8" />,
      color: 'from-blue-500 to-blue-600',
      action: () => setShowUploadModal(true)
    },
    {
      title: 'Schedule Quiz',
      description: 'Create and schedule tests',
      icon: <FiCalendar className="w-8 h-8" />,
      color: 'from-purple to-purple-dark',
      action: () => setShowQuizModal(true)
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

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-amber"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Bar */}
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
            <div className="flex items-center space-x-4">
              <div className="relative group">
                <button className="w-10 h-10 bg-gradient-to-br from-amber to-amber-light rounded-full flex items-center justify-center text-white font-semibold">
                  {user?.name?.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
                </button>
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg py-2 hidden group-hover:block z-10">
                  <button
                    onClick={logout}
                    className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-100"
                  >
                    <FiLogOut className="inline mr-2" />
                    Logout
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-xl shadow-card p-6"
          >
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

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-xl shadow-card p-6"
          >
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

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white rounded-xl shadow-card p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">Quizzes Done</p>
                <p className="text-3xl font-bold text-gray-800 mt-2">{stats.quizzesDone}</p>
              </div>
              <div className="w-12 h-12 bg-green/10 rounded-lg flex items-center justify-center">
                <FiCheckSquare className="w-6 h-6 text-green" />
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-white rounded-xl shadow-card p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">Surveys Filled</p>
                <p className="text-3xl font-bold text-gray-800 mt-2">{stats.surveysFilled}</p>
              </div>
              <div className="w-12 h-12 bg-amber/10 rounded-lg flex items-center justify-center">
                <FiMessageSquare className="w-6 h-6 text-amber" />
              </div>
            </div>
          </motion.div>
        </div>

        {/* Action Cards */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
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

        {/* Recent Activity */}
        <div>
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Recent Activity</h2>
          <div className="bg-white rounded-xl shadow-card p-6">
            {recentActivity.length === 0 ? (
              <div className="text-center py-8">
                <FiFileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No recent activity</p>
              </div>
            ) : (
              <div className="space-y-4">
                {recentActivity.map((activity, index) => (
                  <div key={index} className="flex items-center justify-between py-3 border-b last:border-b-0">
                    <div>
                      <p className="font-semibold text-gray-800">{activity.title}</p>
                      <p className="text-sm text-gray-600">{activity.description}</p>
                    </div>
                    <span className="text-sm text-gray-500">{activity.time}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      {showUploadModal && (
        <UploadNoteModal 
          onClose={() => setShowUploadModal(false)}
          onSuccess={() => {
            setShowUploadModal(false);
            fetchDashboardStats();
          }}
        />
      )}

      {showQuizModal && (
        <ScheduleQuizModal 
          onClose={() => setShowQuizModal(false)}
          onSuccess={() => {
            setShowQuizModal(false);
            fetchDashboardStats();
          }}
        />
      )}
    </div>
  );
};

export default AdminDashboard;