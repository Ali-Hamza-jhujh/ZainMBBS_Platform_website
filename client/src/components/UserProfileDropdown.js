import React, { useState, useRef, useEffect } from 'react';
import { FiLogOut } from 'react-icons/fi';

const UserProfileDropdown = ({
  user,
  onLogout,
  gradientClass = 'from-primary to-purple',
  showProfile = false,
  onProfile
}) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const initials = user?.name
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase() || 'U';

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`w-10 h-10 bg-gradient-to-br ${gradientClass} rounded-full flex items-center justify-center text-white font-semibold ring-2 ring-transparent focus:ring-primary/30 transition-all`}
        aria-expanded={open}
        aria-haspopup="true"
      >
        {initials}
      </button>

      {open && (
        <div className="absolute right-0 top-full pt-1 w-48 z-50">
          <div className="bg-white rounded-lg shadow-lg py-1 border border-gray-100">
            {showProfile && onProfile && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onProfile();
                }}
                className="block w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50"
              >
                Profile
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onLogout();
              }}
              className="block w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50"
            >
              <FiLogOut className="inline mr-2" />
              Logout
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserProfileDropdown;
