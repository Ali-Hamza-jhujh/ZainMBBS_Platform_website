import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import {
  FiArrowLeft,
  FiTrash2,
  FiMessageSquare,
  FiUsers,
  FiTrendingUp
} from 'react-icons/fi';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Area,
  AreaChart
} from 'recharts';

const MBBS_YEARS = [1, 2, 3, 4, 5];
const SATISFACTION_COLORS = {
  'Very satisfied': '#27500A',
  Satisfied: '#4ade80',
  Neutral: '#f59e0b',
  Unsatisfied: '#791F1F'
};

const AdminSurveys = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [surveys, setSurveys] = useState([]);
  const [filter, setFilter] = useState('all');
  const [mbbsYear, setMbbsYear] = useState(null);
  const [loading, setLoading] = useState(true);
  const [publishMonth, setPublishMonth] = useState(new Date().toLocaleString('default', { month: 'long' }));
  const [publishYear, setPublishYear] = useState(new Date().getFullYear());
  const [publishSummary, setPublishSummary] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [surveySettings, setSurveySettings] = useState({ autoMonthly: true, defaultPublishDay: 1 });
  const [configMonth, setConfigMonth] = useState(new Date().toLocaleString('default', { month: 'long' }));
  const [configYear, setConfigYear] = useState(new Date().getFullYear());
  const [configTitle, setConfigTitle] = useState('');
  const [configWelcome, setConfigWelcome] = useState('');
  const [configPublishDay, setConfigPublishDay] = useState(1);
  const [useCustomQuestions, setUseCustomQuestions] = useState(false);
  const [customQuestionsJson, setCustomQuestionsJson] = useState('');
  const [configPublished, setConfigPublished] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [publishingSurvey, setPublishingSurvey] = useState(false);

  useEffect(() => {
    fetchData();
    fetchSurveyConfig();
  }, [filter, mbbsYear]);

  const fetchSurveyConfig = async () => {
    try {
      const { data } = await axios.get('/survey/config', {
        params: { month: configMonth, year: configYear }
      });
      setSurveySettings(data.settings || { autoMonthly: true, defaultPublishDay: 1 });
      if (data.config) {
        setConfigTitle(data.config.title || '');
        setConfigWelcome(data.config.welcomeMessage || '');
        setConfigPublishDay(data.config.publishDay || 1);
        setUseCustomQuestions(data.config.useCustomQuestions || false);
        setConfigPublished(data.config.isPublished || false);
        if (data.config.customQuestions) {
          setCustomQuestionsJson(JSON.stringify(data.config.customQuestions, null, 2));
        }
      }
    } catch {
      /* silent */
    }
  };

  useEffect(() => {
    fetchSurveyConfig();
  }, [configMonth, configYear]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filter === 'mdcat') params.role = 'mdcat';
      if (filter === 'mbbs') params.role = 'mbbs';
      if (filter === 'mbbs' && mbbsYear) params.mbbsYear = mbbsYear;

      const [statsRes, surveysRes] = await Promise.all([
        axios.get('/survey/stats'),
        axios.get('/survey/all', { params })
      ]);

      setStats(statsRes.data.stats);
      setSurveys(surveysRes.data.surveys || []);
    } catch {
      toast.error('Failed to load survey data');
    } finally {
      setLoading(false);
    }
  };

  const handlePublish = async () => {
    if (!window.confirm(`Publish survey report for ${publishMonth} ${publishYear}? Students will see it on their dashboard.`)) return;
    setPublishing(true);
    try {
      const { data } = await axios.post('/survey/reports/publish', {
        month: publishMonth,
        year: publishYear,
        summary: publishSummary
      });
      toast.success(data.message);
    } catch {
      toast.error('Failed to publish report');
    } finally {
      setPublishing(false);
    }
  };

  const handleSaveSurveyConfig = async () => {
    setSavingConfig(true);
    try {
      let customQuestions = null;
      if (useCustomQuestions) {
        customQuestions = JSON.parse(customQuestionsJson || '[]');
      }
      await axios.put('/survey/config', {
        month: configMonth,
        year: configYear,
        title: configTitle,
        welcomeMessage: configWelcome,
        publishDay: configPublishDay,
        useCustomQuestions,
        customQuestions
      });
      await axios.put('/survey/settings', {
        autoMonthly: surveySettings.autoMonthly,
        defaultPublishDay: surveySettings.defaultPublishDay
      });
      toast.success('Survey configuration saved');
      fetchSurveyConfig();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save survey config');
    } finally {
      setSavingConfig(false);
    }
  };

  const handlePublishMonthlySurvey = async () => {
    if (!window.confirm(`Publish the ${configMonth} ${configYear} survey to all students? They will receive email reminders.`)) return;
    setPublishingSurvey(true);
    try {
      const { data } = await axios.post('/survey/config/publish', {
        month: configMonth,
        year: configYear
      });
      toast.success(data.message);
      fetchSurveyConfig();
    } catch {
      toast.error('Failed to publish survey');
    } finally {
      setPublishingSurvey(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this survey response?')) return;
    try {
      await axios.delete(`/survey/${id}`);
      toast.success('Survey deleted');
      fetchData();
    } catch {
      toast.error('Failed to delete survey');
    }
  };

  const satisfactionData = (stats?.satisfactionBreakdown || []).map((item) => ({
    name: item._id,
    value: item.count,
    fill: SATISFACTION_COLORS[item._id] || '#6366f1'
  }));

  const mdcatSatData = (stats?.mdcatSatisfaction || []).map((item) => ({
    name: item._id,
    count: item.count
  }));

  const mbbsSatData = (stats?.mbbsSatisfaction || []).map((item) => ({
    name: item._id,
    count: item.count
  }));

  const mbbsYearData = Object.entries(stats?.mbbsByYear || {}).map(([year, count]) => ({
    name: `Year ${year}`,
    count
  }));

  const subjectData = (stats?.subjectFeedback || []).slice(0, 8).map((item) => ({
    name: item._id?.length > 15 ? `${item._id.substring(0, 15)}…` : item._id,
    fullName: item._id,
    count: item.count
  }));

  const monthlyData = [...(stats?.monthlyTrend || [])]
    .reverse()
    .map((item) => ({
      name: `${item._id.month?.substring(0, 3)} ${item._id.year}`,
      count: item.count
    }));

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
          <h1 className="text-2xl font-bold text-gray-800">Survey Analytics & Responses</h1>
          <p className="text-gray-600 mt-1">MBBS and MDCAT student feedback overview</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Monthly Survey Setup */}
        <div className="bg-white rounded-xl shadow-card p-6 mb-8 border border-primary/20">
          <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
            <div>
              <h3 className="text-lg font-bold text-gray-800">Monthly Survey Setup</h3>
              <p className="text-sm text-gray-500 mt-1">
                Auto-upload on day {surveySettings.defaultPublishDay} each month, or publish manually with custom questions
              </p>
            </div>
            {configPublished && (
              <span className="px-3 py-1 rounded-full bg-green/10 text-green text-xs font-bold">Live for students</span>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Month</label>
              <select value={configMonth} onChange={(e) => setConfigMonth(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm">
                {['January','February','March','April','May','June','July','August','September','October','November','December'].map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Year</label>
              <input type="number" value={configYear} onChange={(e) => setConfigYear(parseInt(e.target.value, 10))} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Publish day (1–28)</label>
              <input type="number" min={1} max={28} value={configPublishDay} onChange={(e) => setConfigPublishDay(parseInt(e.target.value, 10))} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Auto each month</label>
              <select
                value={surveySettings.autoMonthly ? 'yes' : 'no'}
                onChange={(e) => setSurveySettings({ ...surveySettings, autoMonthly: e.target.value === 'yes' })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
              >
                <option value="yes">Yes — automatic</option>
                <option value="no">No — manual only</option>
              </select>
            </div>
          </div>
          <input
            value={configTitle}
            onChange={(e) => setConfigTitle(e.target.value)}
            placeholder="Survey title shown to students"
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm mb-3"
          />
          <textarea
            value={configWelcome}
            onChange={(e) => setConfigWelcome(e.target.value)}
            rows={2}
            placeholder="Welcome message for students (optional)"
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm mb-4"
          />
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-3">
            <input type="checkbox" checked={useCustomQuestions} onChange={(e) => setUseCustomQuestions(e.target.checked)} />
            Use custom questions instead of default (emoji satisfaction, rating, recommend)
          </label>
          {useCustomQuestions && (
            <textarea
              value={customQuestionsJson}
              onChange={(e) => setCustomQuestionsJson(e.target.value)}
              rows={6}
              placeholder='[{"id":"q1","type":"satisfaction","question":"...","required":true}]'
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-mono mb-4"
            />
          )}
          <div className="flex flex-wrap gap-3">
            <button onClick={handleSaveSurveyConfig} disabled={savingConfig} className="px-5 py-2.5 bg-primary text-white rounded-lg font-semibold text-sm disabled:opacity-50">
              {savingConfig ? 'Saving…' : 'Save Configuration'}
            </button>
            <button onClick={handlePublishMonthlySurvey} disabled={publishingSurvey} className="px-5 py-2.5 bg-gradient-to-r from-purple to-primary text-white rounded-lg font-semibold text-sm disabled:opacity-50">
              {publishingSurvey ? 'Publishing…' : 'Publish Survey & Send Emails'}
            </button>
          </div>
          <p className="text-xs text-gray-500 mt-3">
            Reminders: first email when published, then every 5 days until month end if not submitted. Login popup shown on dashboard.
          </p>
        </div>

        {/* Publish Report */}
        <div className="bg-white rounded-xl shadow-card p-6 mb-8 border border-amber/20">
          <h3 className="text-lg font-bold text-gray-800 mb-1">Publish Monthly Report</h3>
          <p className="text-sm text-gray-500 mb-4">Approve and publish survey summary for students to view</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Month</label>
              <select
                value={publishMonth}
                onChange={(e) => setPublishMonth(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
              >
                {['January','February','March','April','May','June','July','August','September','October','November','December'].map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Year</label>
              <input
                type="number"
                value={publishYear}
                onChange={(e) => setPublishYear(parseInt(e.target.value, 10))}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
              />
            </div>
            <div className="flex items-end">
              <button
                onClick={handlePublish}
                disabled={publishing}
                className="w-full py-2.5 bg-amber text-white rounded-lg font-semibold hover:bg-amber/90 disabled:opacity-50 text-sm"
              >
                {publishing ? 'Publishing…' : 'Publish to Students'}
              </button>
            </div>
          </div>
          <textarea
            value={publishSummary}
            onChange={(e) => setPublishSummary(e.target.value)}
            rows={2}
            placeholder="Optional summary message for students…"
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm resize-none"
          />
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-xl shadow-card p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Surveys</p>
                <p className="text-3xl font-bold text-gray-800">{stats?.totalSurveys || 0}</p>
              </div>
              <div className="w-12 h-12 bg-amber/10 rounded-lg flex items-center justify-center">
                <FiMessageSquare className="w-6 h-6 text-amber" />
              </div>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white rounded-xl shadow-card p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">MDCAT Surveys</p>
                <p className="text-3xl font-bold text-primary">{stats?.mdcatSurveys || 0}</p>
                <p className="text-xs text-gray-500 mt-1">{stats?.mdcatParticipationRate || 0}% participation</p>
              </div>
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                <FiUsers className="w-6 h-6 text-primary" />
              </div>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white rounded-xl shadow-card p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">MBBS Surveys</p>
                <p className="text-3xl font-bold text-purple">{stats?.mbbsSurveys || 0}</p>
                <p className="text-xs text-gray-500 mt-1">{stats?.mbbsParticipationRate || 0}% participation</p>
              </div>
              <div className="w-12 h-12 bg-purple/10 rounded-lg flex items-center justify-center">
                <FiUsers className="w-6 h-6 text-purple" />
              </div>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-white rounded-xl shadow-card p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Avg. Rating</p>
                <p className="text-3xl font-bold text-green">
                  {stats?.averageRating ? stats.averageRating.toFixed(1) : 'N/A'}
                </p>
              </div>
              <div className="w-12 h-12 bg-green/10 rounded-lg flex items-center justify-center">
                <FiTrendingUp className="w-6 h-6 text-green" />
              </div>
            </div>
          </motion.div>
        </div>

        {/* Charts Row 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <div className="bg-white rounded-xl shadow-card p-6">
            <h3 className="text-lg font-bold text-gray-800 mb-4">Overall Satisfaction</h3>
            {satisfactionData.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={satisfactionData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={3}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {satisfactionData.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-gray-500 text-center py-12">No data yet</p>
            )}
          </div>

          <div className="bg-white rounded-xl shadow-card p-6">
            <h3 className="text-lg font-bold text-gray-800 mb-4">Survey Trend (Monthly)</h3>
            {monthlyData.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={monthlyData}>
                  <defs>
                    <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="count" stroke="#6366f1" fill="url(#colorCount)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-gray-500 text-center py-12">No trend data yet</p>
            )}
          </div>
        </div>

        {/* Charts Row 2 - Category Comparison */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <div className="bg-white rounded-xl shadow-card p-6">
            <h3 className="text-lg font-bold text-gray-800 mb-1">MDCAT Satisfaction</h3>
            <p className="text-sm text-gray-500 mb-4">{stats?.mdcatSurveys || 0} responses</p>
            {mdcatSatData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={mdcatSatData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-gray-500 text-center py-8">No MDCAT surveys yet</p>
            )}
          </div>

          <div className="bg-white rounded-xl shadow-card p-6">
            <h3 className="text-lg font-bold text-gray-800 mb-1">MBBS Satisfaction</h3>
            <p className="text-sm text-gray-500 mb-4">{stats?.mbbsSurveys || 0} responses</p>
            {mbbsSatData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={mbbsSatData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-gray-500 text-center py-8">No MBBS surveys yet</p>
            )}
          </div>

          <div className="bg-white rounded-xl shadow-card p-6">
            <h3 className="text-lg font-bold text-gray-800 mb-1">MBBS by Year</h3>
            <p className="text-sm text-gray-500 mb-4">Survey count per year</p>
            {mbbsYearData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={mbbsYearData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-gray-500 text-center py-8">No MBBS year data yet</p>
            )}
          </div>
        </div>

        {/* Subject Feedback Chart */}
        <div className="bg-white rounded-xl shadow-card p-6 mb-8">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Subjects Needing More Notes (Top Requests)</h3>
          {subjectData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={subjectData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(value, name, props) => [value, props.payload.fullName]} />
                <Bar dataKey="count" fill="#27500A" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-500 text-center py-8">No subject feedback yet</p>
          )}
        </div>

        {/* Filter Tabs + Survey List */}
        <div className="bg-white rounded-xl shadow-card overflow-hidden">
          <div className="p-5 border-b border-gray-100">
            <h3 className="text-lg font-bold text-gray-800 mb-4">All Survey Responses</h3>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'all', label: 'All Students' },
                { id: 'mdcat', label: 'MDCAT Students' },
                { id: 'mbbs', label: 'MBBS Students' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => {
                    setFilter(tab.id);
                    if (tab.id !== 'mbbs') setMbbsYear(null);
                  }}
                  className={`px-4 py-2 rounded-lg font-medium text-sm transition-all ${
                    filter === tab.id
                      ? 'bg-amber text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {filter === 'mbbs' && (
              <div className="flex flex-wrap gap-2 mt-3">
                <button
                  onClick={() => setMbbsYear(null)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
                    !mbbsYear ? 'bg-purple text-white' : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  All Years
                </button>
                {MBBS_YEARS.map((year) => (
                  <button
                    key={year}
                    onClick={() => setMbbsYear(year)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
                      mbbsYear === year ? 'bg-purple text-white' : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    Year {year}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Student</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Category</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Satisfaction</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Subjects</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Date</th>
                  <th className="px-5 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {surveys.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-gray-500">
                      No survey responses found.
                    </td>
                  </tr>
                ) : (
                  surveys.map((survey) => (
                    <tr key={survey._id} className="hover:bg-gray-50">
                      <td className="px-5 py-3">
                        <p className="font-medium text-gray-800">{survey.userId?.name}</p>
                        <p className="text-xs text-gray-500">{survey.userId?.email}</p>
                      </td>
                      <td className="px-5 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                          survey.userId?.role === 'mdcat'
                            ? 'bg-primary/10 text-primary'
                            : 'bg-purple/10 text-purple'
                        }`}>
                          {survey.userId?.role === 'mdcat'
                            ? 'MDCAT'
                            : `MBBS Y${survey.userId?.mbbsYear}`}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                          survey.satisfaction === 'Very satisfied' || survey.satisfaction === 'Satisfied'
                            ? 'bg-green/10 text-green'
                            : survey.satisfaction === 'Neutral'
                            ? 'bg-amber/10 text-amber'
                            : 'bg-danger/10 text-danger'
                        }`}>
                          {survey.satisfaction}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-sm text-gray-600 max-w-xs truncate">
                        {(survey.subjectFeedback || []).join(', ') || '—'}
                      </td>
                      <td className="px-5 py-3 text-sm text-gray-600">
                        {new Date(survey.submittedAt).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-3 text-center">
                        <button
                          onClick={() => handleDelete(survey._id)}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <FiTrash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminSurveys;
