import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import BackgroundEffects from '../components/BackgroundEffects';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const { resetPassword, verifyOtp, updatePassword } = useAuth();
  
  const [step, setStep] = useState(1); // 1: Email, 2: Code, 3: New Password, 4: Success
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleSendCode = async (e) => {
    e.preventDefault();
    if (isLoading) return;
    setIsLoading(true);
    setError('');
    setMessage('');
    
    try {
      await resetPassword(email);
      setMessage("If this email exists, a reset code has been sent.");
      setStep(2);
    } catch (err) {
      setError(err.message || "Failed to send reset code.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyCode = async (e) => {
    e.preventDefault();
    if (isLoading) return;
    setIsLoading(true);
    setError('');
    
    try {
      await verifyOtp(email, code);
      setStep(3);
    } catch (err) {
      setError("Invalid or expired code.");
    } finally {
      setIsLoading(false);
    }
  };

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
      setStep(4);
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      setError(err.message || "Failed to update password.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-[#030303] text-[#888888] font-sans antialiased min-h-screen flex items-center justify-center relative overflow-hidden">
      <BackgroundEffects />
      
      <div className="relative z-20 w-full max-w-[400px] px-4">
        <div className="flex flex-col items-center mb-8">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#3B82F6] to-[#7C3FFC] flex items-center justify-center mb-3">
                <iconify-icon icon="solar:pen-new-square-linear" width="14" className="text-white"></iconify-icon>
            </div>
            <span className="text-white text-lg font-medium tracking-tight">PostGen</span>
        </div>

        <div className="rounded-3xl p-[1px] bg-gradient-to-br from-white/10 via-white/5 to-transparent">
          <div className="bg-[#18181b]/70 backdrop-blur-2xl rounded-[23px] p-8">
            
            {step === 4 ? (
              <div className="text-center py-6">
                <iconify-icon icon="solar:check-circle-bold" width="48" className="text-[#3B82F6] mb-4"></iconify-icon>
                <h2 className="text-white text-xl font-medium mb-2">Password updated successfully</h2>
                <p className="text-sm text-[#888888]">Redirecting to login...</p>
              </div>
            ) : (
              <>
                <h2 className="text-xl text-white font-medium mb-6 text-center">
                  {step === 1 ? 'Reset Password' : step === 2 ? 'Enter Code' : 'New Password'}
                </h2>
                
                {message && (
                  <div className="bg-green-500/10 border border-green-500/20 text-green-400 text-sm p-3 rounded-xl mb-4 text-center">
                    {message}
                  </div>
                )}
                
                {error && (
                  <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-3 rounded-xl mb-4 text-center">
                    {error}
                  </div>
                )}
                
                {step === 1 && (
                  <form onSubmit={handleSendCode} className="flex flex-col gap-4">
                    <input
                      type="email"
                      required
                      placeholder="Email Address"
                      className="w-full bg-black/20 border border-white/5 rounded-xl px-4 py-3 text-sm text-white placeholder-[#888888] outline-none focus:border-white/20 transition-colors"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                    <button 
                      type="submit" 
                      disabled={isLoading || !email}
                      className="w-full bg-white text-black rounded-full py-3 text-sm font-medium hover:bg-white/90 transition-colors mt-2 flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {isLoading ? <iconify-icon icon="solar:spinner-linear" className="animate-spin"></iconify-icon> : 'Send Code'}
                    </button>
                  </form>
                )}

                {step === 2 && (
                  <form onSubmit={handleVerifyCode} className="flex flex-col gap-4">
                    <input
                      type="text"
                      required
                      placeholder="6-digit code"
                      className="w-full bg-black/20 border border-white/5 rounded-xl px-4 py-3 text-sm text-white placeholder-[#888888] outline-none focus:border-white/20 transition-colors tracking-widest text-center"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                    />
                    <button 
                      type="submit" 
                      disabled={isLoading || code.length < 6}
                      className="w-full bg-[#3B82F6] text-white rounded-full py-3 text-sm font-medium hover:bg-[#3B82F6]/90 transition-colors mt-2 flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {isLoading ? <iconify-icon icon="solar:spinner-linear" className="animate-spin"></iconify-icon> : 'Verify Code'}
                    </button>
                  </form>
                )}

                {step === 3 && (
                  <form onSubmit={handleUpdatePassword} className="flex flex-col gap-4">
                    <input
                      type="password"
                      required
                      placeholder="New Password (min 8 chars)"
                      className="w-full bg-black/20 border border-white/5 rounded-xl px-4 py-3 text-sm text-white placeholder-[#888888] outline-none focus:border-white/20 transition-colors"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <input
                      type="password"
                      required
                      placeholder="Confirm New Password"
                      className="w-full bg-black/20 border border-white/5 rounded-xl px-4 py-3 text-sm text-white placeholder-[#888888] outline-none focus:border-white/20 transition-colors"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                    <button 
                      type="submit" 
                      disabled={isLoading || !password || !confirmPassword}
                      className="w-full bg-white text-black rounded-full py-3 text-sm font-medium hover:bg-white/90 transition-colors mt-2 flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {isLoading ? <iconify-icon icon="solar:spinner-linear" className="animate-spin"></iconify-icon> : 'Update Password'}
                    </button>
                  </form>
                )}

                <div className="mt-6 text-center">
                    <Link to="/login" className="text-[#888888] text-xs hover:text-white transition-colors">
                        &larr; Back to Log in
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
