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
  const { isAuthenticated, isLoading, profile } = useAuth();
  
  if (isLoading) return <div className="min-h-screen bg-[#030303] text-white flex justify-center items-center">Loading...</div>;
  if (!isAuthenticated) return <Navigate to="/" replace />;
  
  // Wait for profile if it's missing but authenticated
  if (!profile) return <div className="min-h-screen bg-[#030303] text-white flex justify-center items-center">Synchronizing...</div>;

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
