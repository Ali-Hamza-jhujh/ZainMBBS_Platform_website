import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import axios from 'axios';
import NotificationBell from '../../components/NotificationBell';
import UserProfileDropdown from '../../components/UserProfileDropdown';
import { FiBook, FiTrendingUp, FiAward, FiCalendar, FiChevronRight } from 'react-icons/fi';
import { motion } from 'framer-motion';
import MBBSSidebar from '../../components/MBBSSidebar';
import QuizScheduleCard from '../../components/QuizScheduleCard';
import SurveyReminderModal from '../../components/SurveyReminderModal';

const statCards = [
  { key: 'testsCompleted', label: 'Tests Completed', icon: FiBook, iconBg: 'bg-purple/10', iconColor: 'text-purple', suffix: '' },
  { key: 'avgScore', label: 'Avg Score', icon: FiTrendingUp, iconBg: 'bg-green/10', iconColor: 'text-green', suffix: '%' },
  { key: 'classRank', label: 'Class Rank', icon: FiAward, iconBg: 'bg-amber/10', iconColor: 'text-amber', prefix: '#', fallback: '—' },
  { key: 'pendingTests', label: 'Pending Tests', icon: FiCalendar, iconBg: 'bg-danger/10', iconColor: 'text-danger', suffix: '' }
];

const MBBSDashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const userYear = user?.mbbsYear || 1;
  const [subjects, setSubjects] = useState([]);
  const [stats, setStats] = useState({
    testsCompleted: 0,
    avgScore: 0,
    classRank: 0,
    pendingTests: 0
  });
  const [scheduledTests, setScheduledTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [surveyInfo, setSurveyInfo] = useState(null);
  const [showSurveyReminder, setShowSurveyReminder] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, [userYear]);

  const fetchDashboardData = async () => {
    try {
      const [subjectsRes, quizzesRes, statsRes, surveyRes] = await Promise.all([
        axios.get('/subjects', { params: { category: 'mbbs', mbbsYear: userYear } }),
        axios.get('/quizzes', { params: { category: 'mbbs', mbbsYear: userYear, limit: 20 } }),
        axios.get('/leaderboard/my-stats', { params: { category: 'mbbs' } }),
        axios.get('/survey/check').catch(() => ({ data: {} }))
      ]);

      setSubjects(subjectsRes.data.subjects || []);

      const quizzes = quizzesRes.data.quizzes || [];
      setScheduledTests(quizzes);

      const liveCount = quizzes.filter((q) => q.quizStatus === 'live').length;
      const upcomingCount = quizzes.filter((q) => q.quizStatus === 'upcoming').length;
      const userStats = statsRes.data.stats || {};

      setStats({
        testsCompleted: userStats.quizzesTaken || 0,
        avgScore: userStats.avgScore || 0,
        classRank: userStats.rank || '—',
        pendingTests: upcomingCount + liveCount
      });

      const surveyData = surveyRes.data || {};
      setSurveyInfo(surveyData);
      if (surveyData.showReminder) {
        const dismissed = sessionStorage.getItem(`survey-dismiss-${surveyData.month}-${surveyData.year}`);
        if (!dismissed) setShowSurveyReminder(true);
      }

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

  const formatStat = (card) => {
    const value = stats[card.key];
    if (card.key === 'classRank') {
      return value && value !== '—' ? `${card.prefix || ''}${value}` : card.fallback || value;
    }
    return `${value}${card.suffix || ''}`;
  };

  const subjectGradients = [
    'from-purple/10 to-primary/10',
    'from-primary/10 to-purple/10',
    'from-green/10 to-purple/10',
    'from-amber/10 to-purple/10',
    'from-purple/10 to-indigo-100'
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-purple/5 to-indigo-50/30">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-purple"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple/5 to-indigo-50/20 flex">
      <SurveyReminderModal
        open={showSurveyReminder}
        onClose={() => {
          setShowSurveyReminder(false);
          if (surveyInfo?.month) {
            sessionStorage.setItem(`survey-dismiss-${surveyInfo.month}-${surveyInfo.year}`, '1');
          }
        }}
        surveyInfo={surveyInfo}
      />

      <MBBSSidebar userYear={userYear} />

      <div className="flex-1 min-w-0">
        {/* Hero Header */}
        <div className="relative overflow-visible z-50">
         <div className="absolute inset-0 bg-gradient-to-r from-indigo-600 via-purple-700 to-violet-600 opacity-95" />
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PGNpcmNsZSBjeD0iMzAiIGN5PSIzMCIgcj0iMiIvPjwvZz48L2c+PC9zdmc+')] opacity-50" />
          <div className="relative px-6 lg:px-8 py-5">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-violet-200 text-sm font-medium">MBBS Clinical Hub</p>
                <h1 className="text-2xl font-bold text-white">MBBS Dashboard</h1>
                <span className="inline-block mt-2 px-3 py-1 bg-white/15 backdrop-blur text-white text-sm font-semibold rounded-full ring-1 ring-white/20">
                  {getYearName(userYear)}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <NotificationBell accent="purple" dark  />
                <UserProfileDropdown
                  user={user}
                  onLogout={() => {
                    logout();
                    navigate('/login');
                  }}
                  gradientClass="from-white/30 to-white/10"
                  showProfile
                  onProfile={() => navigate('/profile')}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 lg:p-8 -mt-4 relative z-0">
          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-10 mt-10">
            {statCards.map((card, index) => {
              const Icon = card.icon;
              return (
                <motion.div
                  key={card.key}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 * index }}
                  className="bg-white/90 backdrop-blur rounded-2xl shadow-soft p-6 border border-white ring-1 ring-gray-100/80"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-500 text-sm font-medium">{card.label}</p>
                      <p className="text-3xl font-extrabold text-gray-900 mt-1 tracking-tight">
                        {formatStat(card)}
                      </p>
                    </div>
                    <div className={`w-12 h-12 ${card.iconBg} rounded-xl flex items-center justify-center`}>
                      <Icon className={`w-6 h-6 ${card.iconColor}`} />
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Subject Grid */}
          <div className="mb-10">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-gray-900">{getYearName(userYear)} Subjects</h2>
              <p className="text-gray-500 text-sm mt-1">Study materials organized by subject</p>
            </div>
            {subjects.length === 0 ? (
              <div className="bg-white rounded-2xl shadow-card p-12 text-center border border-gray-100">
                <div className="text-6xl mb-4">📚</div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">No subjects available</h3>
                <p className="text-gray-600">Content for this year will be added soon</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {subjects.map((item, index) => (
                  <motion.div
                    key={item.subject}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05 * index }}
                    onClick={() =>
                      navigate(`/mbbs/year/${userYear}/subject/${encodeURIComponent(item.subject)}`)
                    }
                    className={`group relative overflow-hidden rounded-2xl cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:shadow-soft bg-gradient-to-br ${subjectGradients[index % subjectGradients.length]} border border-white p-6`}
                  >
                    <div className="absolute top-0 right-0 w-20 h-20 bg-white/30 rounded-full -translate-y-6 translate-x-6 group-hover:scale-110 transition-transform" />
                    <div className="relative">
                      <div className="flex items-center justify-between mb-4">
                        <div className="w-12 h-12 bg-white/70 rounded-xl flex items-center justify-center shadow-sm">
                          <span className="text-2xl">📖</span>
                        </div>
                        <FiChevronRight className="w-5 h-5 text-gray-400 group-hover:text-purple group-hover:translate-x-1 transition-all" />
                      </div>
                      <h3 className="text-lg font-bold text-gray-900 mb-1">{item.subject}</h3>
                      <p className="text-sm text-gray-600 mb-4">{item.count} materials available</p>
                      <div className="h-1.5 bg-white/60 rounded-full overflow-hidden">
                        <div
                         className="h-full bg-gradient-to-r from-indigo-500 to-violet-600 rounded-full transition-all"
                          style={{ width: `${Math.min(100, 15 + (item.count || 0) * 8)}%` }}
                        />
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>

          {/* Scheduled Tests */}
          <div>
            <div className="flex items-center gap-3 mb-6">
             <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center">
                <FiCalendar className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Scheduled Tests</h2>
                <p className="text-gray-500 text-sm">Upcoming and live assessments</p>
              </div>
            </div>
            {scheduledTests.length === 0 ? (
              <div className="bg-white rounded-2xl shadow-card p-12 text-center border border-gray-100">
                <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <FiCalendar className="w-8 h-8 text-gray-300" />
                </div>
                <p className="text-gray-700 font-medium">No scheduled tests at the moment</p>
                <p className="text-sm text-gray-500 mt-2">Check back later for new tests</p>
              </div>
            ) : (
              <div className="space-y-4">
                {scheduledTests.map((test) => (
                  <QuizScheduleCard key={test._id} quiz={test} accent="purple" />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MBBSDashboard;
