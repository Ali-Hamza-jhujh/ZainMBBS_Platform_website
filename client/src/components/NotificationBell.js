import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { FiBell, FiMail, FiCheck } from 'react-icons/fi';
import { formatDateTime } from '../utils/helpers';

const NAVIGABLE_TYPES = ['survey', 'survey_reminder', 'quiz_reminder', 'quiz_result', 'quiz_final', 'quiz_missed'];

const NotificationBell = ({ accent = 'primary', dark = false ,align = 'right'}) => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [hoverId, setHoverId] = useState(null);
  const [loading, setLoading] = useState(false);
  const ref = useRef(null);

  const accentRing = dark
    ? 'text-white/70 hover:text-white'
    : accent === 'purple'
    ? 'hover:text-purple'
    : 'hover:text-primary';

  const fetchNotifications = useCallback(async () => {
    try {
      const { data } = await axios.get('/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      /* silent */
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 120000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleOpen = () => {
    setOpen((prev) => !prev);
    if (!open) fetchNotifications();
  };

  const handleNotificationClick = async (notification) => {
    if (!notification.isRead) {
      try {
        await axios.put(`/notifications/${notification._id}/read`);
        setNotifications((prev) =>
          prev.map((n) => (n._id === notification._id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {
        /* continue */
      }
    }

    if (notification.link && NAVIGABLE_TYPES.includes(notification.type)) {
      setOpen(false);
      try {
        const path = notification.link.startsWith('http')
          ? new URL(notification.link).pathname
          : notification.link;
        navigate(path);
      } catch {
        window.location.href = notification.link;
      }
      return;
    }

    const mailto = `mailto:?subject=${encodeURIComponent(notification.mailtoSubject || notification.subject)}`;
    window.location.href = mailto;
  };

  const markAllRead = async () => {
    setLoading(true);
    try {
      await axios.put('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={handleOpen}
        className={`relative p-2 ${dark ? 'text-white/70' : 'text-gray-600'} ${accentRing} transition-colors`}
        aria-label="Notifications"
      >
        <FiBell className="w-6 h-6" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white rounded-xl shadow-xl border border-gray-100 z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-gray-50/80">
            <h3 className="font-semibold text-gray-800 text-sm">Notifications</h3>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                disabled={loading}
                className="text-xs text-primary font-medium hover:underline disabled:opacity-50"
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="text-center text-gray-500 text-sm py-8">No notifications yet</p>
            ) : (
              notifications.map((n) => (
                <div
                  key={n._id}
                  className="relative"
                  onMouseEnter={() => setHoverId(n._id)}
                  onMouseLeave={() => setHoverId(null)}
                >
                  <button
                    type="button"
                    onClick={() => handleNotificationClick(n)}
                    className={`w-full text-left px-4 py-3 border-b border-gray-50 hover:bg-gray-50 transition-colors ${
                      !n.isRead ? 'bg-primary/5' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`mt-0.5 p-1.5 rounded-lg ${!n.isRead ? 'bg-primary/10' : 'bg-gray-100'}`}>
                        <FiMail className={`w-4 h-4 ${!n.isRead ? 'text-primary' : 'text-gray-400'}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm truncate ${!n.isRead ? 'font-semibold text-gray-900' : 'text-gray-700'}`}>
                          {n.subject}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">{formatDateTime(n.createdAt)}</p>
                      </div>
                      {n.isRead && <FiCheck className="w-4 h-4 text-green flex-shrink-0 mt-1" />}
                    </div>
                  </button>

                  {hoverId === n._id && n.preview && (
                    <div className="absolute left-4 right-4 bottom-full mb-1 z-10 pointer-events-none">
                      <div className="bg-gray-900/95 text-white text-xs rounded-lg px-3 py-2 shadow-lg leading-relaxed">
                        {n.preview}
                        <span className="block mt-1 text-white/60">
                          {n.link && NAVIGABLE_TYPES.includes(n.type) ? 'Click to open' : 'Click to open in email'}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
