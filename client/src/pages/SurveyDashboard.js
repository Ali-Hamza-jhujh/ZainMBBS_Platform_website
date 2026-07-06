import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { FiArrowLeft, FiBarChart2, FiMessageSquare } from 'react-icons/fi';
import { motion } from 'framer-motion';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid
} from 'recharts';

const SATISFACTION_COLORS = {
  'Very satisfied': '#27500A',
  Satisfied: '#4ade80',
  Neutral: '#f59e0b',
  Unsatisfied: '#791F1F'
};

const SurveyDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);

  const dashboardPath = user?.role === 'mdcat' ? '/mdcat/dashboard' : '/mbbs/dashboard';

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      const { data } = await axios.get('/survey/reports');
      const list = data.reports || [];
      setReports(list);
      if (list.length > 0) setSelected(list[0]);
    } catch {
      /* empty */
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-primary" />
      </div>
    );
  }

  const stats = selected?.stats || {};
  const pieData = Object.entries(stats.satisfactionBreakdown || {}).map(([name, value]) => ({
    name,
    value,
    fill: SATISFACTION_COLORS[name] || '#6366f1'
  }));

  const categoryData = [
    { name: 'MDCAT', count: stats.mdcatCount || 0 },
    { name: 'MBBS', count: stats.mbbsCount || 0 }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-5xl mx-auto px-4 py-4">
          <button onClick={() => navigate(dashboardPath)} className="flex items-center gap-2 text-gray-600 hover:text-gray-800 mb-3 text-sm">
            <FiArrowLeft /> Back to dashboard
          </button>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <FiBarChart2 /> Survey Results
          </h1>
          <p className="text-gray-600 text-sm mt-1">Published summaries approved by admin</p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-8">
        {reports.length === 0 ? (
          <div className="bg-white rounded-xl shadow-card p-12 text-center">
            <FiMessageSquare className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-gray-800">No published reports yet</h3>
            <p className="text-gray-500 mt-2">Check back after admin publishes monthly survey results.</p>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap gap-2 mb-6">
              {reports.map((r) => (
                <button
                  key={r._id}
                  onClick={() => setSelected(r)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    selected?._id === r._id ? 'bg-primary text-white' : 'bg-white text-gray-600 shadow-card hover:bg-gray-50'
                  }`}
                >
                  {r.month} {r.year}
                </button>
              ))}
            </div>

            {selected && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div className="bg-white rounded-xl shadow-card p-6 mb-6">
                  <h2 className="text-xl font-bold text-gray-800">{selected.title}</h2>
                  {selected.summary && <p className="text-gray-600 mt-2">{selected.summary}</p>}
                  <p className="text-xs text-gray-400 mt-3">
                    Published {new Date(selected.publishedAt).toLocaleDateString()} · {stats.totalResponses || 0} responses
                  </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white rounded-xl shadow-card p-6">
                    <h3 className="font-bold text-gray-800 mb-4">Satisfaction</h3>
                    {pieData.length > 0 ? (
                      <ResponsiveContainer width="100%" height={240}>
                        <PieChart>
                          <Pie data={pieData} cx="50%" cy="50%" outerRadius={90} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                            {pieData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <p className="text-gray-500 text-center py-8">No data</p>
                    )}
                  </div>

                  <div className="bg-white rounded-xl shadow-card p-6">
                    <h3 className="font-bold text-gray-800 mb-4">Responses by category</h3>
                    <ResponsiveContainer width="100%" height={240}>
                      <BarChart data={categoryData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </motion.div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default SurveyDashboard;
