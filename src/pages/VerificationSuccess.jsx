import React from 'react';
import { Link } from 'react-router-dom';
import { cn } from '../lib/utils';

export default function VerificationSuccess() {
    return (
        <div className="min-h-screen bg-[#030303] text-white flex flex-col justify-center items-center px-4 font-sans relative overflow-hidden">
            {/* Ambient background depth */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.08)_0%,transparent_70%)] pointer-events-none"></div>
            
            {/* Magazine-style boundaries */}
            <div className="absolute left-0 top-0 bottom-0 w-[1px] bg-white/10"></div>
            <div className="absolute right-0 top-0 bottom-0 w-[1px] bg-white/10"></div>
            
            <div className="w-full max-w-md relative z-10">
                {/* Logo Section */}
                <div className="flex flex-col items-center mb-10">
                    <div className="w-14 h-14 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center mb-4 backdrop-blur-sm">
                        <img src="/logo.png" alt="Penvox" className="w-8 h-8 object-contain" />
                    </div>
                    <h1 className="text-xl font-bold tracking-tight">Penvox</h1>
                </div>

                {/* Success Card */}
                <div className="bg-[#0A0A0A] border border-white/10 rounded-[2.5rem] p-8 md:p-10 shadow-2xl backdrop-blur-md relative overflow-hidden">
                    {/* Glossy highlight */}
                    <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>
                    
                    <div className="flex flex-col items-center text-center">
                        <div className="w-16 h-16 bg-[#3B82F6]/10 border border-[#3B82F6]/30 rounded-full flex items-center justify-center mb-6">
                            <iconify-icon icon="solar:check-circle-bold" width="32" className="text-[#3B82F6]"></iconify-icon>
                        </div>
                        
                        <h2 className="text-2xl font-bold mb-4 tracking-tight">Account Verified!</h2>
                        <p className="text-white/60 mb-8 text-sm leading-relaxed max-w-[280px]">
                            Your account has been successfully created and verified. You're ready to start generating content.
                        </p>

                        <Link 
                            to="/login"
                            className={cn(
                                "w-full py-4 bg-white text-black rounded-full font-bold text-sm tracking-tight",
                                "hover:bg-white/90 transition-all duration-300 transform active:scale-[0.98]",
                                "flex items-center justify-center gap-2"
                            )}
                        >
                            Log in to Penvox
                            <iconify-icon icon="solar:arrow-right-up-linear" width="18"></iconify-icon>
                        </Link>
                    </div>
                </div>

                {/* Footer Link */}
                <div className="mt-8 text-center">
                    <p className="text-white/40 text-xs tracking-wide uppercase">
                        Need help? <a href="mailto:support@penvox.org" className="text-white/60 hover:text-white transition-colors">Contact Support</a>
                    </p>
                </div>
            </div>
        </div>
    );
}
