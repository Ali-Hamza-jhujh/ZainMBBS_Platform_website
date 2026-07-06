import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import axios from 'axios';
import { FiBook, FiTrendingUp, FiAward, FiCalendar, FiChevronRight, FiStar } from 'react-icons/fi';
import { motion } from 'framer-motion';
import QuizScheduleCard from '../../components/QuizScheduleCard';
import UserProfileDropdown from '../../components/UserProfileDropdown';
import NotificationBell from '../../components/NotificationBell';
import SurveyReminderModal from '../../components/SurveyReminderModal';

const statCards = [
  { key: 'quizzesTaken', label: 'Quizzes Taken', icon: FiBook, iconBg: 'bg-primary/10', iconColor: 'text-primary', suffix: '' },
  { key: 'avgScore', label: 'Avg Score', icon: FiTrendingUp, iconBg: 'bg-green/10', iconColor: 'text-green', suffix: '%' },
  { key: 'rank', label: 'Your Rank', icon: FiAward, iconBg: 'bg-amber/10', iconColor: 'text-amber', prefix: '#', fallback: '—' },
  { key: 'upcomingTests', label: 'Upcoming Tests', icon: FiCalendar, iconBg: 'bg-purple/10', iconColor: 'text-purple', suffix: '' }
];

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
  const [surveyInfo, setSurveyInfo] = useState(null);
  const [showSurveyReminder, setShowSurveyReminder] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [subjectsRes, quizzesRes, statsRes, surveyRes] = await Promise.all([
        axios.get('/subjects', { params: { category: 'mdcat' } }),
        axios.get('/quizzes', { params: { category: 'mdcat', limit: 20 } }),
        axios.get('/leaderboard/my-stats', { params: { category: 'mdcat' } }),
        axios.get('/survey/check').catch(() => ({ data: {} }))
      ]);

      setSubjects(subjectsRes.data.subjects || []);

      const quizzes = quizzesRes.data.quizzes || [];
      setUpcomingQuizzes(quizzes);

      const liveCount = quizzes.filter((q) => q.quizStatus === 'live').length;
      const upcomingCount = quizzes.filter((q) => q.quizStatus === 'upcoming').length;
      const userStats = statsRes.data.stats || {};

      setStats({
        quizzesTaken: userStats.quizzesTaken || 0,
        avgScore: userStats.avgScore || 0,
        rank: userStats.rank || '—',
        upcomingTests: upcomingCount + liveCount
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

  const subjectIcons = {
    Biology: '🧬',
    Chemistry: '⚗️',
    Physics: '⚛️',
    English: '📚',
    'Logical Reasoning': '🧠'
  };

  const subjectGradients = [
    'from-blue-500/10 to-primary/10',
    'from-purple/10 to-primary/10',
    'from-green/10 to-primary/10',
    'from-amber/10 to-primary/10',
    'from-primary/10 to-purple/10'
  ];

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const formatStat = (card) => {
    const value = stats[card.key];
    if (card.key === 'rank') {
      return value && value !== '—' ? `${card.prefix || ''}${value}` : card.fallback || value;
    }
    return `${value}${card.suffix || ''}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50/30 to-purple/5">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/40 to-indigo-50/30">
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

      {/* Hero Header */}
     <div className="relative overflow-visible z-50">
        <div className="absolute inset-0 bg-gradient-to-r from-primary via-primary-dark to-purple opacity-95" />
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PGNpcmNsZSBjeD0iMzAiIGN5PSIzMCIgcj0iMiIvPjwvZz48L2c+PC9zdmc+')] opacity-50" />
        <div className="relative z-50 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-white/15 backdrop-blur rounded-2xl flex items-center justify-center ring-2 ring-white/20">
                <span className="text-white font-bold text-lg">MP</span>
              </div>
              <div>
                <p className="text-blue-100 text-sm font-medium flex items-center gap-1">
                  <FiStar className="w-4 h-4" /> MDCAT Preparation Hub
                </p>
                <h1 className="text-2xl font-bold text-white">
                  {getGreeting()}, {user?.name?.split(' ')[0]}!
                </h1>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <NotificationBell accent="primary" dark />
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

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 pb-12 relative z-10 m-16">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-10 mt-24">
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

        {/* Subject Library */}
        <div className="mb-10">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Subject Library</h2>
              <p className="text-gray-500 text-sm mt-1">Notes, books & materials by subject</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {subjects.map((item, index) => (
              <motion.div
                key={item.subject}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 * index }}
                onClick={() => navigate(`/mdcat/subject/${encodeURIComponent(item.subject || item.name)}`)}
                className={`group relative overflow-hidden rounded-2xl cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:shadow-soft bg-gradient-to-br ${subjectGradients[index % subjectGradients.length]} border border-white p-6`}
              >
                <div className="absolute top-0 right-0 w-24 h-24 bg-white/30 rounded-full -translate-y-8 translate-x-8 group-hover:scale-110 transition-transform" />
                <div className="relative">
                  <div className="flex items-center justify-between mb-4">
                    <div className="text-4xl drop-shadow-sm">{subjectIcons[item.subject] || '📖'}</div>
                    <FiChevronRight className="w-5 h-5 text-gray-400 group-hover:text-primary group-hover:translate-x-1 transition-all" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 mb-1">{item.subject}</h3>
                  <p className="text-sm text-gray-600">{item.count} notes available</p>
                  <div className="mt-4 h-1.5 bg-white/60 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-primary to-purple rounded-full transition-all group-hover:w-full"
                      style={{ width: `${Math.min(100, 20 + (item.count || 0) * 8)}%` }}
                    />
                  </div>
                </div>
              </motion.div>
            ))}

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 * subjects.length }}
              className="rounded-2xl border-2 border-dashed border-gray-200 bg-white/50 p-6 flex items-center justify-center"
            >
              <div className="text-center">
                <div className="text-4xl mb-2">🚀</div>
                <h3 className="text-lg font-bold text-gray-600">More Coming Soon</h3>
                <p className="text-sm text-gray-400 mt-1">Stay tuned!</p>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Scheduled Quizzes */}
        <div>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-purple flex items-center justify-center">
              <FiCalendar className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Scheduled Quizzes</h2>
              <p className="text-gray-500 text-sm">Live tests and upcoming challenges</p>
            </div>
          </div>
          {upcomingQuizzes.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-card p-12 text-center border border-gray-100">
              <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <FiCalendar className="w-8 h-8 text-gray-300" />
              </div>
              <p className="text-gray-700 font-medium">No scheduled quizzes at the moment</p>
              <p className="text-sm text-gray-500 mt-2">Check back later for new tests</p>
            </div>
          ) : (
            <div className="space-y-4">
              {upcomingQuizzes.map((quiz) => (
                <QuizScheduleCard key={quiz._id} quiz={quiz} accent="primary" />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MDCATDashboard;
