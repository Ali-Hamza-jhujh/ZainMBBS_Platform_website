import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { Toaster } from 'react-hot-toast';
import ProtectedRoute from './components/ProtectedRoute';

// Auth Pages
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Profile from './pages/Profile';

// MDCAT Pages
import MDCATDashboard from './pages/mdcat/MDCATDashboard'
import MDCATSubject from './pages/mdcat/MDCATSubject';

// MBBS Pages
import MBBSSubject from './pages/mbbs/MBBSSubject';
import MBBSDashboard from './pages/mbbs/MBBSDashboard';
// Quiz Pages
import TakeQuiz from './pages/quiz/TakeQuiz';
import QuizResult from './pages/quiz/QuizResult';
import QuizSubmitted from './pages/quiz/QuizSubmitted';

// Shared Pages
import Leaderboard from './pages/Leaderboard';
import Survey from './pages/Survey';
import SurveyDashboard from './pages/SurveyDashboard';

// Admin Pages
import AdminLogin from './pages/admin/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminResults from './pages/admin/AdminResults';
import AdminSurveys from './pages/admin/AdminSurveys';

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password/:token" element={<ResetPassword />} />
            <Route path="/admin/login" element={<AdminLogin />} />

            {/* MDCAT Student Routes */}
            <Route
              path="/mdcat/dashboard"
              element={
                <ProtectedRoute allowedRoles={['mdcat']}>
                  <MDCATDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/mdcat/subject/:subjectName"
              element={
                <ProtectedRoute allowedRoles={['mdcat']}>
                  <MDCATSubject />
                </ProtectedRoute>
              }
            />

            {/* MBBS Student Routes */}
            <Route
              path="/mbbs/dashboard"
              element={
                <ProtectedRoute allowedRoles={['mbbs']}>
                  <MBBSDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/mbbs/year/:yearNumber/subject/:subjectName"
              element={
                <ProtectedRoute allowedRoles={['mbbs']}>
                  <MBBSSubject />
                </ProtectedRoute>
              }
            />

            {/* Quiz Routes (Both MDCAT and MBBS) */}
            <Route
              path="/quiz/:quizId"
              element={
                <ProtectedRoute allowedRoles={['mdcat', 'mbbs']}>
                  <TakeQuiz />
                </ProtectedRoute>
              }
            />
            <Route
              path="/quiz/:quizId/submitted"
              element={
                <ProtectedRoute allowedRoles={['mdcat', 'mbbs']}>
                  <QuizSubmitted />
                </ProtectedRoute>
              }
            />
            <Route
              path="/quiz/:quizId/result"
              element={
                <ProtectedRoute allowedRoles={['mdcat', 'mbbs']}>
                  <QuizResult />
                </ProtectedRoute>
              }
            />

            {/* Leaderboard Routes */}
            <Route
              path="/leaderboard"
              element={
                <ProtectedRoute allowedRoles={['mdcat', 'mbbs']}>
                  <Leaderboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/leaderboard/:quizId"
              element={
                <ProtectedRoute allowedRoles={['mdcat', 'mbbs']}>
                  <Leaderboard />
                </ProtectedRoute>
              }
            />

            {/* Survey Route */}
            <Route
              path="/survey/dashboard"
              element={
                <ProtectedRoute allowedRoles={['mdcat', 'mbbs']}>
                  <SurveyDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute allowedRoles={['mdcat', 'mbbs']}>
                  <Profile />
                </ProtectedRoute>
              }
            />
            <Route
              path="/survey"
              element={
                <ProtectedRoute allowedRoles={['mdcat', 'mbbs']}>
                  <Survey />
                </ProtectedRoute>
              }
            />

            {/* Admin Routes */}
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/results"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminResults />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/surveys"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminSurveys />
                </ProtectedRoute>
              }
            />

            {/* 404 Route */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>

          {/* Toast Notifications */}
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#fff',
                color: '#333',
                padding: '16px',
                borderRadius: '12px',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
              },
              success: {
                iconTheme: {
                  primary: '#27500A',
                  secondary: '#fff',
                },
              },
              error: {
                iconTheme: {
                  primary: '#791F1F',
                  secondary: '#fff',
                },
              },
            }}
          />
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;