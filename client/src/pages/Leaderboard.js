import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { FiTrophy, FiAward, FiMedal, FiFilter, FiArrowLeft } from 'react-icons/fi';
import { motion } from 'framer-motion';

const Leaderboard = () => {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [leaderboard, setLeaderboard] = useState([]);
  const [quiz, setQuiz] = useState(null);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (quizId) {
      fetchQuizLeaderboard();
    } else {
      fetchGeneralLeaderboard();
    }
  }, [quizId, selectedSubject]);

  const fetchQuizLeaderboard = async () => {
    try {
      const { data } = await axios.get(`/leaderboard/quiz/${quizId}`);
      setLeaderboard(data.leaderboard);
      setQuiz(data.quiz);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
      setLoading(false);
    }
  };

  const fetchGeneralLeaderboard = async () => {
    try {
      const params = {
        category: user.role === 'admin' ? undefined : user.role
      };

      if (user.role === 'mbbs') {
        params.year = user.mbbsYear;
      }

      if (selectedSubject) {
        params.subject = selectedSubject;
      }

      const { data } = await axios.get('/leaderboard', { params });
      setLeaderboard(data.leaderboard);

      // Extract unique subjects
      const uniqueSubjects = [...new Set(
        data.leaderboard.flatMap(entry => 
          entry.user.role === user.role ? [selectedSubject] : []
        )
      )];
      setSubjects(uniqueSubjects);
      
      setLoading(false);
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
      setLoading(false);
    }
  };

  const getPodiumPosition = (rank) => {
    if (rank === 1) return { color: 'from-yellow-400 to-yellow-600', icon: '👑', height: 'h-32', order: 2 };
    if (rank === 2) return { color: 'from-gray-300 to-gray-500', icon: '🥈', height: 'h-24', order: 1 };
    if (rank === 3) return { color: 'from-orange-400 to-orange-600', icon: '🥉', height: 'h-20', order: 3 };
    return null;
  };

  const getInitials = (name) => {
    const names = name.split(' ');
    if (names.length >= 2) {
      return (names[0][0] + names[names.length - 1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  const topThree = leaderboard.slice(0, 3);
  const restOfLeaderboard = leaderboard.slice(3);

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-800 mb-4"
          >
            <FiArrowLeft className="w-5 h-5" />
            <span>Back</span>
          </button>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 mb-2">
                {quizId ? 'Quiz Leaderboard' : 'Leaderboard'}
              </h1>
              {quiz && (
                <p className="text-gray-600">{quiz.title} - {quiz.subject}</p>
              )}
              {!quizId && (
                <p className="text-gray-600">
                  {user.role === 'mdcat' ? 'MDCAT Students' : `MBBS Year ${user.mbbsYear} Students`}
                </p>
              )}
            </div>
            {!quizId && (
              <div className="flex items-center space-x-2">
                <FiFilter className="w-5 h-5 text-gray-600" />
                <select
                  value={selectedSubject}
                  onChange={(e) => setSelectedSubject(e.target.value)}
                  className="px-4 py-2 border-2 border-gray-200 rounded-lg focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                >
                  <option value="">All Subjects</option>
                  {subjects.map(subject => (
                    <option key={subject} value={subject}>{subject}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {leaderboard.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-card p-12 text-center">
            <FiTrophy className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-800 mb-2">No rankings yet</h3>
            <p className="text-gray-600">Be the first to take a quiz and appear on the leaderboard!</p>
          </div>
        ) : (
          <>
            {/* Top 3 Podium */}
            {topThree.length > 0 && (
              <div className="mb-12">
                <div className="flex items-end justify-center gap-4 mb-8">
                  {topThree.map((entry, index) => {
                    const podium = getPodiumPosition(entry.rank || index + 1);
                    if (!podium) return null;

                    const score = quizId ? entry.score : entry.avgScore;
                    const userName = quizId ? entry.user.name : entry.user.name;

                    return (
                      <motion.div
                        key={entry.rank || index}
                        initial={{ opacity: 0, y: 50 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 * podium.order }}
                        className="flex flex-col items-center"
                        style={{ order: podium.order }}
                      >
                        <div className="text-4xl mb-2">{podium.icon}</div>
                        <div className={`w-24 h-24 rounded-full bg-gradient-to-br ${podium.color} flex items-center justify-center text-white font-bold text-2xl shadow-xl mb-3`}>
                          {getInitials(userName)}
                        </div>
                        <h3 className="font-bold text-gray-800 text-center mb-1">{userName}</h3>
                        <p className="text-2xl font-bold text-primary">{score}%</p>
                        {!quizId && (
                          <p className="text-sm text-gray-600">{entry.quizzesTaken} tests</p>
                        )}
                        <div className={`mt-4 ${podium.height} w-32 bg-gradient-to-br ${podium.color} rounded-t-xl flex items-center justify-center`}>
                          <span className="text-white font-bold text-3xl">#{entry.rank || index + 1}</span>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Full Ranking Table */}
            <div className="bg-white rounded-2xl shadow-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b-2 border-gray-200">
                    <tr>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Rank</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Student Name</th>
                      <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">Score</th>
                      {!quizId && (
                        <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">Tests Taken</th>
                      )}
                      {quizId && (
                        <>
                          <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">Correct</th>
                          <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">Wrong</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {leaderboard.map((entry, index) => {
                      const isCurrentUser = quizId 
                        ? entry.user._id === user.id 
                        : entry.user._id === user.id;
                      const score = quizId ? entry.score : entry.avgScore;
                      const userName = quizId ? entry.user.name : entry.user.name;
                      const rank = entry.rank || index + 1;

                      return (
                        <motion.tr
                          key={index}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 0.05 * index }}
                          className={`hover:bg-gray-50 transition-colors ${
                            isCurrentUser ? 'bg-blue-50' : ''
                          }`}
                        >
                          <td className="px-6 py-4">
                            <div className="flex items-center space-x-2">
                              {rank <= 3 ? (
                                <span className="text-2xl">
                                  {rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉'}
                                </span>
                              ) : (
                                <span className="font-bold text-gray-700">#{rank}</span>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center space-x-3">
                              <div className="w-10 h-10 bg-gradient-to-br from-primary to-purple rounded-full flex items-center justify-center text-white font-semibold text-sm">
                                {getInitials(userName)}
                              </div>
                              <div>
                                <p className="font-semibold text-gray-800">
                                  {userName}
                                  {isCurrentUser && (
                                    <span className="ml-2 text-xs bg-primary text-white px-2 py-1 rounded-full">You</span>
                                  )}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-center">
                            <span className="font-bold text-lg text-primary">{score}%</span>
                          </td>
                          {!quizId && (
                            <td className="px-6 py-4 text-center">
                              <span className="text-gray-700">{entry.quizzesTaken}</span>
                            </td>
                          )}
                          {quizId && (
                            <>
                              <td className="px-6 py-4 text-center">
                                <span className="text-green font-semibold">{entry.correctAnswers}</span>
                              </td>
                              <td className="px-6 py-4 text-center">
                                <span className="text-danger font-semibold">{entry.wrongAnswers}</span>
                              </td>
                            </>
                          )}
                        </motion.tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Leaderboard;