import React, { useState } from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import BackgroundEffects from '../components/BackgroundEffects';
import LoadingButton from '../components/ui/LoadingButton';

export default function Login() {
  const navigate = useNavigate();
  const { login, loginWithGoogle, isAuthenticated } = useAuth();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleLogin = async () => {
    try {
      await loginWithGoogle();
    } catch (err) {
      setError(err.message || "Failed to login with Google");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isLoading) return;
    setIsLoading(true);
    setError('');
    
    try {
      await login(formData.email, formData.password);
      navigate('/app/generate');
    } catch (err) {
      setError("Invalid email or password");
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
            <h2 className="text-xl text-white font-medium mb-6 text-center">Log In</h2>
            
            {error && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-3 rounded-xl mb-4 text-center">
                {error}
              </div>
            )}
            
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <input
                type="email"
                required
                placeholder="Email Address"
                className="w-full bg-black/20 border border-white/5 rounded-xl px-4 py-3 text-sm text-white placeholder-[#888888] outline-none focus:border-white/20 transition-colors"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
              />
              
              <div>
                  <div className="relative group/pass">
                      <input
                        type={showPassword ? "text" : "password"}
                        required
                        placeholder="Password"
                        className="w-full bg-black/20 border border-white/5 rounded-xl px-4 py-3 pr-10 text-sm text-white placeholder-[#888888] outline-none focus:border-white/20 transition-colors"
                        value={formData.password}
                        onChange={(e) => setFormData({...formData, password: e.target.value})}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-0 bottom-0 flex items-center text-[#888888] hover:text-white transition-colors"
                      >
                        <iconify-icon icon={showPassword ? "solar:eye-bold" : "solar:eye-closed-bold"} width="20"></iconify-icon>
                      </button>
                  </div>
                  <div className="flex justify-end mt-2">
                      <Link to="/forgot-password" className="text-[#3B82F6] text-xs hover:underline">Forgot password?</Link>
                  </div>
              </div>

              <LoadingButton 
                isLoading={isLoading} 
                disabled={!formData.email || !formData.password}
                className="mt-2"
              >
                Log In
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

            <div className="mt-6 text-center">
                <Link to="/signup" className="text-[#888888] text-xs hover:text-white transition-colors">
                    Don't have an account? Sign up &rarr;
                </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
