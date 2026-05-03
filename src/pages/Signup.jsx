import React, { useState } from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import BackgroundEffects from '../components/BackgroundEffects';
import { isRealEmail } from '../utils/emailValidator';
import LoadingButton from '../components/ui/LoadingButton';

export default function Signup() {
  const navigate = useNavigate();
  const { signup, loginWithGoogle, isAuthenticated } = useAuth();
  const [formData, setFormData] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleLogin = async () => {
    try {
      await loginWithGoogle();
    } catch (err) {
      setError(err.message || "Failed to login with Google");
    }
  };

  // Simplified password strength calculation
  const getStrength = (pass) => {
    if (!pass) return 0;
    if (pass.length < 8) return 1;
    if (pass.match(/[0-9]/) && pass.match(/[a-zA-Z]/)) return 3;
    return 2;
  };

  const strength = getStrength(formData.password);

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    
    // 1. Double-fire protection: prevent call if already loading
    if (isLoading) {
      console.warn("Signup attempt blocked: already in progress");
      return;
    }

    console.log("🚀 Signup triggered", { email: formData.email });
    setIsLoading(true);
    setError('');
    
    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match");
      setIsLoading(false);
      return;
    }

    if (!isRealEmail(formData.email)) {
      setError("Please use a real email address (e.g. Gmail, Outlook). Disposable emails are not allowed.");
      setIsLoading(false);
      return;
    }

    try {
      await signup(formData.email, formData.password);
      setIsSuccess(true);
      console.log("✅ Signup triggered - check email for verification");
    } catch (err) {
      console.error("❌ Signup error details:", err);
      if (err.message.includes('already registered')) {
        setError("Account already exists");
      } else if (err.message.includes('rate limit')) {
        setError("Too many requests. Please wait a minute before trying again.");
      } else {
        setError(err.message || "Failed to create account");
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (isAuthenticated) {
    return <Navigate to="/app/generate" replace />;
  }

  return (
    <div className="bg-[#030303] text-[#888888] font-sans antialiased min-h-screen flex items-center justify-center relative overflow-hidden">
      <BackgroundEffects />
      
      <div className="relative z-20 w-full max-w-[400px] px-4">
        <Link to="/" className="flex flex-col items-center mb-8 hover:opacity-80 transition-opacity">
            <div className="w-10 h-10 rounded-full overflow-hidden border border-white/10 mb-3">
                <img src="/logo.png" alt="Penvox" className="w-full h-full object-cover" />
            </div>
            <span className="text-white text-lg font-medium tracking-tight">Penvox</span>
        </Link>

        <div className="rounded-3xl p-[1px] bg-gradient-to-br from-white/10 via-white/5 to-transparent">
          <div className="bg-[#18181b]/70 backdrop-blur-2xl rounded-[23px] p-8">
            {isSuccess ? (
                <div className="flex flex-col items-center text-center py-6">
                    <iconify-icon icon="solar:check-circle-bold" width="48" className="text-[#3B82F6] mb-4"></iconify-icon>
                    <h2 className="text-white text-xl font-medium mb-2">Check your email</h2>
                    <p className="text-sm text-[#888888] mb-6">
                        Please check your email to verify your account. <br/>
                        We've sent a link to <span className="text-white font-medium">{formData.email}</span>.
                    </p>
                    <Link to="/login" className="bg-white text-black px-8 py-2 rounded-full text-sm font-medium hover:bg-white/90 transition-colors">
                      Back to Sign In
                    </Link>
                </div>
            ) : (
                <>
                <h2 className="text-xl text-white font-medium mb-6 text-center">Create Account</h2>
                
                {error && (
                  <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-3 rounded-xl mb-4 text-center">
                    {error}
                  </div>
                )}
                
                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                  <input
                    type="text"
                    required
                    placeholder="Full Name"
                    className="w-full bg-black/20 border border-white/5 rounded-xl px-4 py-3 text-sm text-white placeholder-[#888888] outline-none focus:border-white/20 transition-colors"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                  />
                  
                  <input
                    type="email"
                    required
                    placeholder="Email Address"
                    className="w-full bg-black/20 border border-white/5 rounded-xl px-4 py-3 text-sm text-white placeholder-[#888888] outline-none focus:border-white/20 transition-colors"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                  />
                  
                  <div className="relative group/pass">
                      <input
                        type={showPassword ? "text" : "password"}
                        required
                        placeholder="Password (min 8 chars)"
                        className="w-full bg-black/20 border border-white/5 rounded-xl px-4 py-3 pr-10 text-sm text-white placeholder-[#888888] outline-none focus:border-white/20 transition-colors"
                        value={formData.password}
                        onChange={(e) => setFormData({...formData, password: e.target.value})}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-0 bottom-0 flex items-center text-[#888888] hover:text-white transition-colors"
                      >
                        <iconify-icon icon={showPassword ? "solar:eye-bold" : "solar:eye-closed-bold"} width="18"></iconify-icon>
                      </button>
                      {formData.password && (
                        <div className="absolute bottom-[-8px] left-2 right-2 flex gap-1">
                            <div className={`h-1 flex-1 rounded-full ${strength >= 1 ? 'bg-red-500' : 'bg-white/5'}`}></div>
                            <div className={`h-1 flex-1 rounded-full ${strength >= 2 ? 'bg-yellow-400' : 'bg-white/5'}`}></div>
                            <div className={`h-1 flex-1 rounded-full ${strength >= 3 ? 'bg-[#3B82F6]' : 'bg-white/5'}`}></div>
                        </div>
                      )}
                  </div>

                  <div className="relative group/pass">
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        required
                        placeholder="Confirm Password"
                        className="w-full bg-black/20 border border-white/5 rounded-xl px-4 py-3 pr-10 text-sm text-white placeholder-[#888888] outline-none focus:border-white/20 transition-colors"
                        value={formData.confirmPassword}
                        onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className={`absolute ${formData.confirmPassword && formData.confirmPassword === formData.password ? 'right-10' : 'right-3'} top-0 bottom-0 flex items-center text-[#888888] hover:text-white transition-colors`}
                      >
                        <iconify-icon icon={showConfirmPassword ? "solar:eye-bold" : "solar:eye-closed-bold"} width="18"></iconify-icon>
                      </button>
                      {formData.confirmPassword && formData.confirmPassword === formData.password && (
                          <iconify-icon icon="solar:check-circle-linear" className="absolute right-3 top-3.5 text-[#3B82F6]" width="18"></iconify-icon>
                      )}
                  </div>

                  <LoadingButton 
                    isLoading={isLoading} 
                    disabled={formData.password !== formData.confirmPassword || formData.password.length < 8 || !formData.email || !formData.name}
                    className="mt-2"
                  >
                    Create Account
                  </LoadingButton>
                </form>

                <div className="flex items-center gap-4 my-6">
                    <div className="flex-1 h-px bg-white/5"></div>
                    <span className="text-[#888888] text-xs">or continue with</span>
                    <div className="flex-1 h-px bg-white/5"></div>
                </div>

                <button 
                  onClick={handleGoogleLogin}
                  className="w-full flex items-center justify-center gap-2 bg-[#18181b] border border-white/10 text-white text-sm rounded-full py-3 hover:bg-white/5 transition-colors"
                >
                    <iconify-icon icon="logos:google-icon"></iconify-icon>
                    Continue with Google
                </button>

                <div className="mt-8 text-center px-4">
                    <p className="text-[#888888] text-[10px] leading-relaxed uppercase tracking-wider opacity-60">
                      By signing up, you agree to our <br/>
                      <Link to="/terms" className="text-white hover:underline transition-colors">Terms of Service</Link> & <Link to="/privacy" className="text-white hover:underline transition-colors">Privacy Policy</Link>
                    </p>
                </div>

                <div className="mt-6 text-center">
                    <Link to="/login" className="text-[#888888] text-xs hover:text-white transition-colors">
                        Already have an account? Log in &rarr;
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
