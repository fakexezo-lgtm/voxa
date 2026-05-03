import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import BackgroundEffects from '../components/BackgroundEffects';
import { supabase } from '../utils/supabase';
import { useAuth } from '../context/AuthContext';

export default function Onboarding() {
  const navigate = useNavigate();
  const { user, profile, refetchProfile } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const containerRef = useRef(null);
  const contentRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.welcome-item', {
        y: 30,
        opacity: 0,
        duration: 0.8,
        stagger: 0.2,
        ease: 'power3.out'
      });
      
      gsap.to('.glow-effect', {
        opacity: 0.6,
        duration: 2,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut'
      });
    }, containerRef);
    
    return () => ctx.revert();
  }, []);

  const handleFinish = async () => {
    if (!user) return;
    setIsLoading(true);
    setError(null);
    
    try {
      const { error: updateError } = await supabase
        .from('user_profiles')
        .update({
          onboarding_completed: true
        })
        .eq('id', user.id);

      if (updateError) throw updateError;

      // Update local profile state
      await refetchProfile();
      
      // Add a nice exit animation before navigating
      gsap.to(contentRef.current, {
        opacity: 0,
        scale: 0.95,
        duration: 0.5,
        onComplete: () => navigate('/app/generate')
      });
    } catch (err) {
      console.error('[Onboarding] Error saving data:', err);
      setError('Something went wrong. Please try again.');
      setIsLoading(false);
    }
  };

  const displayName = profile?.full_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || "there";

  return (
    <div ref={containerRef} className="bg-[#030303] text-[#888888] font-sans antialiased min-h-screen flex flex-col items-center justify-center relative overflow-hidden">
      <BackgroundEffects />
      
      {/* Background Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-blue-600/10 blur-[120px] rounded-full glow-effect opacity-30 pointer-events-none"></div>

      <div ref={contentRef} className="relative z-20 w-full max-w-[540px] px-6 text-center">
        <div className="welcome-item mb-8 flex justify-center">
          <div className="w-20 h-20 rounded-3xl overflow-hidden p-1 bg-gradient-to-br from-white/20 to-transparent">
            <div className="w-full h-full bg-[#030303] rounded-[20px] flex items-center justify-center">
              <img src="/logo.png" alt="Penvox" className="w-12 h-12 object-contain" />
            </div>
          </div>
        </div>

        <h1 className="welcome-item text-4xl sm:text-5xl font-medium text-white tracking-tight mb-4 leading-tight">
          Welcome to <span className="text-[#3B82F6]">Penvox</span>
        </h1>
        
        <p className="welcome-item text-lg text-[#888888] mb-12 max-w-[400px] mx-auto leading-relaxed">
          Hey {displayName}, ready to turn your ideas into high-quality posts in seconds?
        </p>

        {error && (
          <div className="welcome-item mb-6 p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm">
            {error}
          </div>
        )}

        <div className="welcome-item flex flex-col items-center gap-6">
          <button 
            onClick={handleFinish}
            disabled={isLoading}
            className="group relative px-10 py-4 bg-white text-black rounded-full font-medium text-lg hover:bg-white/90 transition-all active:scale-95 disabled:opacity-50 overflow-hidden shadow-[0_0_20px_rgba(255,255,255,0.1)]"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-blue-400/20 to-purple-400/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            <span className="relative flex items-center gap-2">
              {isLoading ? (
                <>
                  <iconify-icon icon="solar:spinner-linear" className="animate-spin"></iconify-icon>
                  Setting up...
                </>
              ) : (
                <>
                  Start Generating
                  <iconify-icon icon="solar:arrow-right-linear" className="group-hover:translate-x-1 transition-transform"></iconify-icon>
                </>
              )}
            </span>
          </button>
          
          <div className="flex items-center gap-4 text-[10px] uppercase tracking-[0.2em] font-bold text-white/20">
            <span className="h-px w-8 bg-white/10"></span>
            AI Powered Creativity
            <span className="h-px w-8 bg-white/10"></span>
          </div>
        </div>
      </div>

      {/* Decorative corners */}
      <div className="fixed top-0 left-0 w-32 h-32 border-t border-l border-white/5 m-8 rounded-tl-3xl pointer-events-none"></div>
      <div className="fixed bottom-0 right-0 w-32 h-32 border-b border-r border-white/5 m-8 rounded-br-3xl pointer-events-none"></div>
    </div>
  );
}
