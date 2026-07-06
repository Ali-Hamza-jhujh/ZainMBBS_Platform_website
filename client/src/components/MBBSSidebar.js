import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FiHome, FiUser, FiLogOut } from 'react-icons/fi';
import NotificationBell from './NotificationBell';

const MBBSSidebar = ({ userYear }) => {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const yearNames = {
    1: '1st Year',
    2: '2nd Year',
    3: '3rd Year',
    4: '4th Year',
    5: '5th Year'
  };

  return (
    <div className="w-64 bg-gradient-to-b from-indigo-950 via-violet-950 to-indigo-950 min-h-screen flex flex-col">
      <div className="p-6 border-b border-indigo-800/50">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-violet-500 rounded-xl flex items-center justify-center">
            <span className="text-white font-bold text-lg">MP</span>
          </div>
          <div>
            <h2 className="text-white font-bold text-lg">MBBS Portal</h2>
            <p className="text-white/60 text-xs">Medical Education</p>
          </div>
        </div>
      </div>

      <div className="flex-1 py-6">
        <div className="px-4 mb-6">
          <button
            onClick={() => navigate('/mbbs/dashboard')}
            className="w-full flex items-center space-x-3 px-4 py-3 text-white hover:bg-white/10 rounded-lg transition-colors"
          >
            <FiHome className="w-5 h-5" />
            <span className="font-medium">Dashboard</span>
          </button>
          <div className="w-full flex items-center space-x-3 px-4 py-3 mt-2">
            <NotificationBell accent="purple" dark />
            <span className="font-medium text-white/70 text-sm">Notifications</span>
          </div>
        </div>

        <div className="px-4">
          <div className="text-white/40 text-xs font-semibold uppercase tracking-wider mb-3 px-4">
            Your Year
          </div>
          <div className="px-4 py-3 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg">
            <span className="font-medium">{yearNames[userYear] || `${userYear}th Year`}</span>
            <p className="text-white/70 text-xs mt-1">Content is limited to your registered year</p>
          </div>
        </div>

        <div className="px-4 mt-8">
          <div className="text-white/40 text-xs font-semibold uppercase tracking-wider mb-3 px-4">
            Account
          </div>
          <button
            onClick={() => navigate('/profile')}
            className="w-full flex items-center space-x-3 px-4 py-3 text-white/70 hover:bg-white/10 rounded-lg transition-colors"
          >
            <FiUser className="w-5 h-5" />
            <span className="font-medium">Profile</span>
          </button>
          <button
            onClick={logout}
            className="w-full flex items-center space-x-3 px-4 py-3 text-red-400 hover:bg-white/10 rounded-lg transition-colors mt-2"
          >
            <FiLogOut className="w-5 h-5" />
            <span className="font-medium">Logout</span>
          </button>
        </div>
      </div>

      <div className="p-4 border-t border-indigo-800/50">
        <p className="text-white/40 text-xs text-center">
          © {new Date().getFullYear()} MedPrep Pakistan
        </p>
      </div>
    </div>
  );
};

export default MBBSSidebar;
