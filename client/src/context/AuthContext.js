import React, { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(localStorage.getItem('token'));

  // Configure axios defaults
  axios.defaults.baseURL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

  // Set auth token in axios headers
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      localStorage.setItem('token', token);
      fetchUser();
    } else {
      delete axios.defaults.headers.common['Authorization'];
      localStorage.removeItem('token');
      setLoading(false);
    }
  }, [token]);

  // Fetch current user
  const fetchUser = async () => {
    try {
      const { data } = await axios.get('/auth/me');
      setUser(data.user);
    } catch (error) {
      console.error('Failed to fetch user:', error);
      setToken(null);
    } finally {
      setLoading(false);
    }
  };

  // Register
  const register = async (userData) => {
    try {
      const { data } = await axios.post('/auth/register', userData);
      // setToken(data.token);
      // setUser(data.user);
      toast.success(data.message);
      return { success: true };
    } catch (error) {
      const message =
    error.response?.data?.errors?.[0]?.message ||
    error.response?.data?.message ||
    'Registration failed';
      toast.error(message);
      return { success: false, message};
    }
  };

  // Login
  const login = async (credentials) => {
    try {
      const { data } = await axios.post('/auth/login', credentials);
       if (!data.user.isVerified) {
      toast.error('Please verify your email before login');
      return { success: false };
    }
      // Set token synchronously before navigation to avoid 401 race on dashboard
      localStorage.setItem('token', data.token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
      setToken(data.token);
      setUser(data.user);
      toast.success(data.message);
      return { success: true, user: data.user };
    } catch (error) {
      const message =
    error.response?.data?.errors?.[0]?.message ||
    error.response?.data?.message ||
     'Login failed';
      toast.error(message);
      return { success: false, message };
    }
  };

  // Logout
  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
    toast.success('Logged out successfully');
  };

  // Verify email
  const verifyEmail = async (token) => {
    try {
      const { data } = await axios.post('/auth/verify-email', { token });
      if (user) {
        setUser({ ...user, isVerified: true });
      }
      toast.success(data.message);
      return { success: true };
    } catch (error) {
      const message =
    error.response?.data?.errors?.[0]?.message ||
    error.response?.data?.message ||
      'Verification failed';
      toast.error(message);
      return { success: false, message };
    }
  };

  const value = {
    user,
    token,
    loading,
    register,
    login,
    logout,
    verifyEmail,
    isAuthenticated: !!user,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};