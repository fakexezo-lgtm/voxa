import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import AIPostGenerator from './pages/AIPostGenerator';
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import Signup from './pages/Signup';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Onboarding from './pages/Onboarding';
import Privacy from './pages/Privacy';
import Terms from './pages/Terms';

import Pricing from './pages/Pricing';
import AdminDashboard from './pages/AdminDashboard';
import VerificationSuccess from './pages/VerificationSuccess';

const ProtectedRoute = ({ children, skipOnboardingCheck = false }) => {
  const { isAuthenticated, isLoading, profile, logout } = useAuth();
  
  if (isLoading) return (
    <div className="min-h-screen bg-[#030303] text-white flex flex-col justify-center items-center gap-6">
      <iconify-icon icon="solar:spinner-linear" width="32" className="animate-spin text-blue-500"></iconify-icon>
      <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-gray-500">Loading</p>
    </div>
  );

  if (!isAuthenticated) return <Navigate to="/" replace />;
  
  // If profile hasn't loaded yet, show a brief sync screen with escape hatch
  if (!profile) return (
    <div className="min-h-screen bg-[#030303] text-white flex flex-col justify-center items-center gap-6 px-6 text-center">
      <iconify-icon icon="solar:spinner-linear" width="28" className="animate-spin text-blue-500"></iconify-icon>
      <p className="text-sm text-gray-500">Syncing your profile...</p>
      <button 
        onClick={logout}
        className="text-[10px] uppercase tracking-widest font-bold text-gray-600 hover:text-white transition-colors underline underline-offset-4 mt-4"
      >
        Logout and try again
      </button>
    </div>
  );

  // Admins NEVER see onboarding
  const isAdmin = profile.is_admin === true || profile.role === 'admin';

  // Enforce onboarding for regular (non-admin) users only
  if (!skipOnboardingCheck && !isAdmin && !profile.onboarding_completed) {
    return <Navigate to="/onboarding" replace />;
  }
  
  return children;
};

// Auto-redirect authenticated users from public pages to app
const PublicRoute = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();
  
  if (isLoading) return children; // Don't block landing page while loading
  if (isAuthenticated) return <Navigate to="/app/generate" replace />;
  
  return children;
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/pricing" element={<Pricing />} />
          {/* Auth Routes — redirect to app if already logged in */}
          <Route path="/login" element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          } />
          <Route path="/signup" element={
            <PublicRoute>
              <Signup />
            </PublicRoute>
          } />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/verify-success" element={<VerificationSuccess />} />
          <Route path="/onboarding" element={
            <ProtectedRoute skipOnboardingCheck>
              <Onboarding />
            </ProtectedRoute>
          } />

          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          
          {/* App Routes */}
          <Route path="/app/generate" element={
            <ProtectedRoute>
              <AIPostGenerator />
            </ProtectedRoute>
          } />
          
          <Route path="/admin" element={
            <ProtectedRoute>
              <AdminDashboard />
            </ProtectedRoute>
          } />

          {/* Fallbacks */}
          <Route path="/app" element={<Navigate to="/app/generate" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
