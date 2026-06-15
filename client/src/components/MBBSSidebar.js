import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FiHome, FiBell, FiUser, FiLogOut } from 'react-icons/fi';
import { motion } from 'framer-motion';

const MBBSSidebar = ({ selectedYear, setSelectedYear, userYear }) => {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const years = [
    { number: 1, name: '1st Year' },
    { number: 2, name: '2nd Year' },
    { number: 3, name: '3rd Year' },
    { number: 4, name: '4th Year' },
    { number: 5, name: '5th Year' },
  ];

  return (
    <div className="w-64 bg-[#042C53] min-h-screen flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b border-white/10">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-br from-purple to-purple-light rounded-xl flex items-center justify-center">
            <span className="text-white font-bold text-lg">MP</span>
          </div>
          <div>
            <h2 className="text-white font-bold text-lg">MBBS Portal</h2>
            <p className="text-white/60 text-xs">Medical Education</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex-1 py-6">
        {/* Main Links */}
        <div className="px-4 mb-6">
          <button
            onClick={() => navigate('/mbbs/dashboard')}
            className="w-full flex items-center space-x-3 px-4 py-3 text-white hover:bg-white/10 rounded-lg transition-colors"
          >
            <FiHome className="w-5 h-5" />
            <span className="font-medium">Dashboard</span>
          </button>
          <button
            className="w-full flex items-center space-x-3 px-4 py-3 text-white/70 hover:bg-white/10 rounded-lg transition-colors mt-2"
          >
            <FiBell className="w-5 h-5" />
            <span className="font-medium">Notifications</span>
          </button>
        </div>

        {/* Years Section */}
        <div className="px-4">
          <div className="text-white/40 text-xs font-semibold uppercase tracking-wider mb-3 px-4">
            Years
          </div>
          <div className="space-y-1">
            {years.map((year) => (
              <motion.button
                key={year.number}
                whileHover={{ x: 4 }}
                onClick={() => setSelectedYear(year.number)}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-lg transition-all ${
                  selectedYear === year.number
                    ? 'bg-purple text-white shadow-lg'
                    : 'text-white/70 hover:bg-white/10'
                }`}
              >
                <span className="font-medium">{year.name}</span>
                {year.number === userYear && (
                  <span className="w-2 h-2 bg-green rounded-full"></span>
                )}
              </motion.button>
            ))}
          </div>
        </div>

        {/* Account Section */}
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

      {/* Footer */}
      <div className="p-4 border-t border-white/10">
        <p className="text-white/40 text-xs text-center">
          © 2024 MedPrep Pakistan
        </p>
      </div>
    </div>
  );
};

export default MBBSSidebar;