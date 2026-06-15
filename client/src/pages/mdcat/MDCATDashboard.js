import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import axios from 'axios';
import { FiBell, FiBook, FiTrendingUp, FiAward, FiCalendar, FiChevronRight } from 'react-icons/fi';
import { motion } from 'framer-motion';

const MDCATDashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [stats, setStats] = useState({
    quizzesTaken: 0,
    avgScore: 0,
    rank: 0,
    upcomingTests: 0
  });
  const [upcomingQuizzes, setUpcomingQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      // Fetch subjects
      const { data: subjectsData } = await axios.get('/notes/subjects/mdcat');
      setSubjects(subjectsData.subjects);

      // Fetch stats (will be implemented with quiz system)
      // For now, using placeholder data
      setStats({
        quizzesTaken: 12,
        avgScore: 78,
        rank: 45,
        upcomingTests: 3
      });

      setLoading(false);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setLoading(false);
    }
  };

  const subjectIcons = {
    Biology: '🧬',
    Chemistry: '⚗️',
    Physics: '⚛️',
    English: '📚',
    'Logical Reasoning': '🧠',
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-primary"></div>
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
              <div className="w-10 h-10 bg-gradient-to-br from-primary to-primary-dark rounded-xl flex items-center justify-center">
                <span className="text-white font-bold text-lg">MP</span>
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-800">
                  {getGreeting()}, {user?.name?.split(' ')[0]}!
                </h1>
                <span className="inline-block px-2 py-1 bg-primary/10 text-primary text-xs font-semibold rounded mt-1">
                  MDCAT Student
                </span>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <button className="relative p-2 text-gray-600 hover:text-primary transition-colors">
                <FiBell className="w-6 h-6" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
              </button>
              <div className="relative group">
                <button className="w-10 h-10 bg-gradient-to-br from-primary to-purple rounded-full flex items-center justify-center text-white font-semibold">
                  {user?.name?.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
                </button>
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg py-2 hidden group-hover:block z-10">
                  <button
                    onClick={() => navigate('/profile')}
                    className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                  >
                    Profile
                  </button>
                  <button
                    onClick={logout}
                    className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-100"
                  >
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
                <p className="text-gray-600 text-sm font-medium">Quizzes Taken</p>
                <p className="text-3xl font-bold text-gray-800 mt-2">{stats.quizzesTaken}</p>
              </div>
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                <FiBook className="w-6 h-6 text-primary" />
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
                <p className="text-gray-600 text-sm font-medium">Avg Score</p>
                <p className="text-3xl font-bold text-gray-800 mt-2">{stats.avgScore}%</p>
              </div>
              <div className="w-12 h-12 bg-green/10 rounded-lg flex items-center justify-center">
                <FiTrendingUp className="w-6 h-6 text-green" />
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
                <p className="text-gray-600 text-sm font-medium">Your Rank</p>
                <p className="text-3xl font-bold text-gray-800 mt-2">#{stats.rank}</p>
              </div>
              <div className="w-12 h-12 bg-amber/10 rounded-lg flex items-center justify-center">
                <FiAward className="w-6 h-6 text-amber" />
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
                <p className="text-gray-600 text-sm font-medium">Upcoming Tests</p>
                <p className="text-3xl font-bold text-gray-800 mt-2">{stats.upcomingTests}</p>
              </div>
              <div className="w-12 h-12 bg-purple/10 rounded-lg flex items-center justify-center">
                <FiCalendar className="w-6 h-6 text-purple" />
              </div>
            </div>
          </motion.div>
        </div>

        {/* Subject Library */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Subject Library</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {subjects.map((item, index) => (
              <motion.div
                key={item.subject}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * index }}
                onClick={() => navigate(`/mdcat/subject/${item.subject}`)}
                className="bg-white rounded-xl shadow-card p-6 cursor-pointer hover:shadow-lg transition-all group"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="text-4xl">{subjectIcons[item.subject] || '📖'}</div>
                  <FiChevronRight className="w-5 h-5 text-gray-400 group-hover:text-primary transition-colors" />
                </div>
                <h3 className="text-lg font-bold text-gray-800 mb-2">{item.subject}</h3>
                <p className="text-sm text-gray-600">{item.count} notes available</p>
              </motion.div>
            ))}
            
            {/* More Coming Soon Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 * subjects.length }}
              className="bg-gradient-to-br from-gray-100 to-gray-200 rounded-xl shadow-card p-6 flex items-center justify-center"
            >
              <div className="text-center">
                <div className="text-4xl mb-2">🚀</div>
                <h3 className="text-lg font-bold text-gray-600">More Coming Soon</h3>
                <p className="text-sm text-gray-500 mt-1">Stay tuned!</p>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Upcoming Quizzes */}
        <div>
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Upcoming Quizzes</h2>
          {upcomingQuizzes.length === 0 ? (
            <div className="bg-white rounded-xl shadow-card p-8 text-center">
              <FiCalendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No upcoming quizzes at the moment</p>
              <p className="text-sm text-gray-500 mt-2">Check back later for new tests</p>
            </div>
          ) : (
            <div className="space-y-4">
              {upcomingQuizzes.map((quiz) => (
                <div key={quiz.id} className="bg-white rounded-xl shadow-card p-6 flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-gray-800">{quiz.title}</h3>
                    <p className="text-sm text-gray-600 mt-1">
                      {quiz.subject} • {quiz.duration} minutes
                    </p>
                    <p className="text-sm text-gray-500 mt-1">
                      Scheduled: {new Date(quiz.date).toLocaleDateString()}
                    </p>
                  </div>
                  <button className="px-6 py-2 bg-primary text-white rounded-lg font-semibold hover:bg-primary-dark transition-colors">
                    {quiz.isLive ? 'Start' : 'Soon'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MDCATDashboard;