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
      <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-gray-500">Authenticating</p>
    </div>
  );

  if (!isAuthenticated) return <Navigate to="/" replace />;
  
  if (!profile) return (
    <div className="min-h-screen bg-[#030303] text-white flex flex-col justify-center items-center gap-8 px-6 text-center">
      <div className="relative">
        <div className="absolute inset-0 bg-blue-500/20 blur-[60px] rounded-full"></div>
        <iconify-icon icon="solar:database-linear" width="48" className="relative text-blue-400"></iconify-icon>
      </div>
      <div className="flex flex-col gap-2 max-w-xs">
        <h2 className="text-xl font-medium tracking-tight">Synchronizing Profile</h2>
        <p className="text-sm text-gray-500">We're retrieving your account details from the cloud. This usually takes just a second.</p>
      </div>
      <div className="flex flex-col items-center gap-4">
        <iconify-icon icon="solar:spinner-linear" width="24" className="animate-spin text-gray-600"></iconify-icon>
        <button 
          onClick={logout}
          className="text-[10px] uppercase tracking-widest font-bold text-gray-600 hover:text-white transition-colors underline underline-offset-4"
        >
          Logout and try again
        </button>
      </div>
    </div>
  );

  // Enforce onboarding for regular users
  if (!skipOnboardingCheck && !profile.onboarding_completed && profile.role !== 'admin' && !profile.is_admin) {
    return <Navigate to="/onboarding" replace />;
  }
  
  return children;
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/pricing" element={<Pricing />} />
          {/* Auth Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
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
