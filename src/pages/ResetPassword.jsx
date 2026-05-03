import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import BackgroundEffects from '../components/BackgroundEffects';

export default function ResetPassword() {
  const navigate = useNavigate();
  const location = useLocation();
  const { updatePassword, isAuthenticated, isLoading: authLoading } = useAuth();
  
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState('');

  // Handle the recovery session
  useEffect(() => {
    // If not loading and not authenticated, redirect to login
    // We wait for the AuthContext to finish loading the session from the URL hash
    if (!authLoading && !isAuthenticated) {
      const timer = setTimeout(() => {
        if (!isAuthenticated) navigate('/login');
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [isAuthenticated, authLoading, navigate]);

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    if (isLoading) return;
    
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }

    setIsLoading(true);
    setError('');
    
    try {
      await updatePassword(password);
      setIsSuccess(true);
      setTimeout(() => navigate('/login'), 3000);
    } catch (err) {
      setError(err.message || "Failed to update password. Link might be expired.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-[#030303] text-[#888888] font-sans antialiased min-h-screen flex items-center justify-center relative overflow-hidden">
      <BackgroundEffects />
      
      <div className="relative z-20 w-full max-w-[400px] px-4">
        <div className="flex flex-col items-center mb-8">
            <div className="w-10 h-10 rounded-full overflow-hidden border border-white/10 mb-3">
                <img src="/logo.png" alt="Penvox" className="w-full h-full object-cover" />
            </div>
            <span className="text-white text-lg font-medium tracking-tight">Penvox</span>
        </div>

        <div className="rounded-3xl p-[1px] bg-gradient-to-br from-white/10 via-white/5 to-transparent">
          <div className="bg-[#18181b]/70 backdrop-blur-2xl rounded-[23px] p-8">
            
            {isSuccess ? (
              <div className="text-center py-6">
                <iconify-icon icon="solar:check-circle-bold" width="48" className="text-[#3B82F6] mb-4"></iconify-icon>
                <h2 className="text-white text-xl font-medium mb-2">Password updated successfully</h2>
                <p className="text-sm text-[#888888] mb-6">Your new password is now active. You are all set to continue securely.</p>
                <button 
                  onClick={() => navigate('/login')}
                  className="bg-white text-black px-6 py-2 rounded-full text-sm font-medium hover:bg-white/90 transition-colors"
                >
                  Back to Sign In
                </button>
              </div>
            ) : (
              <>
                <h2 className="text-xl text-white font-medium mb-2 text-center">Create New Password</h2>
                <p className="text-xs text-[#888888] mb-6 text-center">Set a secure password for your account</p>
                
                {error && (
                  <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-3 rounded-xl mb-4 text-center">
                    {error}
                  </div>
                )}
                
                <form onSubmit={handleUpdatePassword} className="flex flex-col gap-4">
                  <div className="relative group/pass">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      placeholder="New Password (min 8 chars)"
                      className="w-full bg-black/20 border border-white/5 rounded-xl px-4 py-3 pr-10 text-sm text-white placeholder-[#888888] outline-none focus:border-white/20 transition-colors"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-0 bottom-0 flex items-center text-[#888888] hover:text-white transition-colors"
                    >
                      <iconify-icon icon={showPassword ? "solar:eye-bold" : "solar:eye-closed-bold"} width="20"></iconify-icon>
                    </button>
                  </div>
                  <div className="relative group/pass">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      required
                      placeholder="Confirm New Password"
                      className="w-full bg-black/20 border border-white/5 rounded-xl px-4 py-3 pr-10 text-sm text-white placeholder-[#888888] outline-none focus:border-white/20 transition-colors"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-0 bottom-0 flex items-center text-[#888888] hover:text-white transition-colors"
                    >
                      <iconify-icon icon={showConfirmPassword ? "solar:eye-bold" : "solar:eye-closed-bold"} width="20"></iconify-icon>
                    </button>
                  </div>
                  <button 
                    type="submit" 
                    disabled={isLoading || !password || !confirmPassword}
                    className="w-full bg-white text-black rounded-full py-3 text-sm font-medium hover:bg-white/90 transition-colors mt-2 flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isLoading ? <iconify-icon icon="solar:spinner-linear" className="animate-spin"></iconify-icon> : 'Update Password and Sign In'}
                  </button>
                </form>
                <div className="mt-6 text-center flex flex-col gap-2">
                    <Link to="/login" className="text-[#888888] text-xs hover:text-white transition-colors">
                        Back to Sign In
                    </Link>
                    <Link to="/signup" className="text-[#888888] text-xs hover:text-white transition-colors">
                        Back to Sign Up
                    </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
