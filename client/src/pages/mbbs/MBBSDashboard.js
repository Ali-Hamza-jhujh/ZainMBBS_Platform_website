import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import axios from 'axios';
import { FiBell, FiBook, FiTrendingUp, FiAward, FiCalendar, FiChevronRight, FiLogOut, FiUser } from 'react-icons/fi';
import { motion } from 'framer-motion';
import MBBSSidebar from '../../components/MBBSSidebar';

const MBBSDashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [selectedYear, setSelectedYear] = useState(user?.mbbsYear || 1);
  const [subjects, setSubjects] = useState([]);
  const [stats, setStats] = useState({
    testsCompleted: 0,
    avgScore: 0,
    classRank: 0,
    pendingTests: 0
  });
  const [scheduledTests, setScheduledTests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, [selectedYear]);

  const fetchDashboardData = async () => {
    try {
      // Fetch subjects for selected year
      const { data: subjectsData } = await axios.get('/notes/subjects/mbbs', {
        params: { mbbsYear: selectedYear }
      });
      setSubjects(subjectsData.subjects);

      // Fetch stats (will be implemented with quiz system)
      // Stats are always for user's own year
      setStats({
        testsCompleted: 8,
        avgScore: 82,
        classRank: 23,
        pendingTests: 2
      });

      setLoading(false);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setLoading(false);
    }
  };

  const getYearName = (year) => {
    const names = ['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year'];
    return names[year - 1];
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-purple"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <MBBSSidebar 
        selectedYear={selectedYear} 
        setSelectedYear={setSelectedYear}
        userYear={user?.mbbsYear}
      />

      {/* Main Content */}
      <div className="flex-1">
        {/* Top Bar */}
        <div className="bg-white shadow-sm border-b">
          <div className="px-8 py-4">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-2xl font-bold text-gray-800">MBBS Dashboard</h1>
                <div className="flex items-center space-x-2 mt-1">
                  <span className="inline-block px-3 py-1 bg-purple/10 text-purple text-sm font-semibold rounded-full">
                    {getYearName(selectedYear)}
                  </span>
                  {selectedYear !== user?.mbbsYear && (
                    <span className="text-xs text-gray-500">
                      (Viewing different year)
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center space-x-4">
                <button className="relative p-2 text-gray-600 hover:text-purple transition-colors">
                  <FiBell className="w-6 h-6" />
                  <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
                </button>
                <div className="w-10 h-10 bg-gradient-to-br from-purple to-purple-dark rounded-full flex items-center justify-center text-white font-semibold">
                  {user?.name?.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Dashboard Content */}
        <div className="p-8">
          {/* Stats Cards - Only show for user's own year */}
          {selectedYear === user?.mbbsYear && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-white rounded-xl shadow-card p-6"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm font-medium">Tests Completed</p>
                    <p className="text-3xl font-bold text-gray-800 mt-2">{stats.testsCompleted}</p>
                  </div>
                  <div className="w-12 h-12 bg-purple/10 rounded-lg flex items-center justify-center">
                    <FiBook className="w-6 h-6 text-purple" />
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
                    <p className="text-gray-600 text-sm font-medium">Class Rank</p>
                    <p className="text-3xl font-bold text-gray-800 mt-2">#{stats.classRank}</p>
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
                    <p className="text-gray-600 text-sm font-medium">Pending Tests</p>
                    <p className="text-3xl font-bold text-gray-800 mt-2">{stats.pendingTests}</p>
                  </div>
                  <div className="w-12 h-12 bg-danger/10 rounded-lg flex items-center justify-center">
                    <FiCalendar className="w-6 h-6 text-danger" />
                  </div>
                </div>
              </motion.div>
            </div>
          )}

          {/* Info Banner for viewing different year */}
          {selectedYear !== user?.mbbsYear && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-8">
              <p className="text-blue-800 text-sm">
                📚 You are viewing content for <strong>{getYearName(selectedYear)}</strong>. 
                Your dashboard statistics reflect your own year ({getYearName(user?.mbbsYear)}).
              </p>
            </div>
          )}

          {/* Subject Grid */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">
              {getYearName(selectedYear)} Subjects
            </h2>
            {subjects.length === 0 ? (
              <div className="bg-white rounded-xl shadow-card p-12 text-center">
                <div className="text-6xl mb-4">📚</div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">No subjects available</h3>
                <p className="text-gray-600">Content for this year will be added soon</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {subjects.map((item, index) => (
                  <motion.div
                    key={item.subject}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05 * index }}
                    onClick={() => navigate(`/mbbs/year/${selectedYear}/subject/${item.subject}`)}
                    className="bg-white rounded-xl shadow-card p-6 cursor-pointer hover:shadow-lg transition-all group"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-12 h-12 bg-purple/10 rounded-lg flex items-center justify-center">
                        <span className="text-2xl">📖</span>
                      </div>
                      <FiChevronRight className="w-5 h-5 text-gray-400 group-hover:text-purple transition-colors" />
                    </div>
                    <h3 className="text-lg font-bold text-gray-800 mb-2">{item.subject}</h3>
                    <p className="text-sm text-gray-600 mb-3">{item.count} notes available</p>
                    {/* Progress bar - placeholder */}
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-gradient-to-r from-purple to-purple-dark h-2 rounded-full"
                        style={{ width: `${Math.floor(Math.random() * 60) + 20}%` }}
                      ></div>
                    </div>
                    <p className="text-xs text-gray-500 mt-2">Progress</p>
                  </motion.div>
                ))}
              </div>
            )}
          </div>

          {/* Scheduled Tests - Only for user's own year */}
          {selectedYear === user?.mbbsYear && (
            <div>
              <h2 className="text-2xl font-bold text-gray-800 mb-6">Scheduled Tests</h2>
              {scheduledTests.length === 0 ? (
                <div className="bg-white rounded-xl shadow-card p-8 text-center">
                  <FiCalendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">No scheduled tests at the moment</p>
                  <p className="text-sm text-gray-500 mt-2">Check back later for new tests</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {scheduledTests.map((test) => (
                    <div key={test.id} className="bg-white rounded-xl shadow-card p-6 flex items-center justify-between">
                      <div>
                        <h3 className="text-lg font-bold text-gray-800">{test.title}</h3>
                        <p className="text-sm text-gray-600 mt-1">
                          {test.subject} • {test.duration} minutes
                        </p>
                        <p className="text-sm text-gray-500 mt-1">
                          Scheduled: {new Date(test.date).toLocaleDateString()}
                        </p>
                      </div>
                      <button className="px-6 py-2 bg-purple text-white rounded-lg font-semibold hover:bg-purple-dark transition-colors">
                        Take Test
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MBBSDashboard;