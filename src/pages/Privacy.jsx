import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { cn } from '../lib/utils';

const HatchPattern = ({ side = 'left' }) => (
    <div className={`w-4 sm:w-6 md:w-8 lg:w-12 self-stretch relative overflow-hidden ${side === 'right' ? 'border-l' : 'border-r'} border-white/15 pointer-events-none bg-[#000000] [transform:translateZ(0)]`}>
        <div className={`w-[120px] sm:w-[140px] md:w-[162px] ${side === 'right' ? 'right-[-40px] sm:right-[-50px] md:right-[-58px]' : 'left-[-40px] sm:left-[-50px] md:left-[-58px]'} top-[-120px] absolute flex flex-col justify-start items-start opacity-15 will-change-transform`}>
            {Array.from({ length: 60 }).map((_, i) => (
                <div key={i} className="self-stretch h-3 sm:h-4 rotate-[-45deg] origin-top-left outline outline-[0.5px] outline-white outline-offset-[-0.25px]"></div>
            ))}
        </div>
    </div>
);

const LegalSection = ({ title, children }) => (
    <div className="mb-12 scroll-reveal">
        <h2 className="text-xl font-bold text-white mb-4 tracking-tight uppercase tracking-[0.1em]">{title}</h2>
        <div className="text-white/60 leading-relaxed font-light space-y-4">
            {children}
        </div>
    </div>
);

export default function Privacy() {
    useEffect(() => {
        window.scrollTo(0, 0);
        document.body.style.backgroundColor = '#000000';
    }, []);

    return (
        <div className="!bg-[#000000] min-h-[100dvh] text-white font-['Plus_Jakarta_Sans',sans-serif] selection:bg-[#3B82F6]/30 selection:text-white" style={{ backgroundColor: '#000000' }}>
            <Navbar />
            
            <main className="relative z-10 flex flex-col items-center w-full bg-[#000000]" style={{ backgroundColor: '#000000' }}>
                <div className="w-full max-w-[1400px] relative border-x border-white/20 flex flex-col min-h-screen bg-[#000000]" style={{ backgroundColor: '#000000' }}>
                    {/* Vertical Boundary Lines */}
                    <div className="absolute left-0 top-0 bottom-0 w-[1px] bg-gradient-to-b from-white/20 via-white/10 to-white/20 z-0"></div>
                    <div className="absolute right-0 top-0 bottom-0 w-[1px] bg-gradient-to-b from-white/20 via-white/10 to-white/20 z-0"></div>

                    <div className="flex justify-center items-stretch w-full flex-1">
                        <HatchPattern side="left" />
                        
                        <div className="flex-1 px-6 sm:px-12 md:px-20 py-32 max-w-4xl mx-auto relative z-10">
                            <div className="mb-16 text-center md:text-left">
                                <div className="inline-block px-3 py-1 bg-blue-500/10 border border-blue-500/20 rounded-full text-[10px] uppercase tracking-[0.2em] font-bold text-blue-400 mb-6">
                                    Legal
                                </div>
                                <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-white mb-6">
                                    Privacy Policy
                                </h1>
                                <p className="text-white/40 text-sm uppercase tracking-widest">
                                    Last Updated: May 2024
                                </p>
                            </div>

                            <div className="prose prose-invert max-w-none">
                                <LegalSection title="Introduction">
                                    <p>
                                        Welcome to Penvox. Your privacy is important to us. This policy explains how we collect, use, and protect your information when you use our AI content generation tool.
                                    </p>
                                </LegalSection>

                                <LegalSection title="Data We Collect">
                                    <ul className="list-disc pl-5 space-y-2">
                                        <li><strong>Authentication Data:</strong> We collect your email address and basic profile info when you sign up via Email or Google Login.</li>
                                        <li><strong>Usage Data:</strong> We track basic interactions like the number of posts generated and your selected preferences to improve our service.</li>
                                        <li><strong>Content Data:</strong> We temporarily process the ideas or YouTube links you provide to generate your content.</li>
                                    </ul>
                                </LegalSection>

                                <LegalSection title="How We Use Your Data">
                                    <p>We use your information solely to:</p>
                                    <ul className="list-disc pl-5 space-y-2">
                                        <li>Provide and maintain the Penvox service.</li>
                                        <li>Personalize your experience and content generation.</li>
                                        <li>Communicate important updates or support responses.</li>
                                        <li>Prevent misuse and ensure security.</li>
                                    </ul>
                                </LegalSection>

                                <LegalSection title="Data Sharing & Selling">
                                    <p className="text-white font-medium">
                                        We do not sell, rent, or share your personal data with third parties for marketing purposes.
                                    </p>
                                    <p>
                                        We only share data with essential service providers (like Supabase for database hosting or Groq/OpenAI for AI processing) as necessary to run the app.
                                    </p>
                                </LegalSection>

                                <LegalSection title="Data Security">
                                    <p>
                                        We use industry-standard encryption and security protocols to protect your data. While no system is 100% secure, we strive to use commercially acceptable means to protect your personal information.
                                    </p>
                                </LegalSection>

                                <LegalSection title="Your Rights">
                                    <p>
                                        You have the right to access, update, or delete your data at any time. You can do this through your account settings or by contacting us directly.
                                    </p>
                                </LegalSection>

                                <LegalSection title="Contact Us">
                                    <p>
                                        If you have any questions about this Privacy Policy, please reach out to us at:
                                    </p>
                                    <a href="mailto:hamzabukhari07@gmail.com" className="text-blue-400 hover:underline">hamzabukhari07@gmail.com</a>
                                </LegalSection>
                            </div>
                        </div>

                        <HatchPattern side="right" />
                    </div>

                    {/* 🧾 FOOTER - INTEGRATED INTO MAGAZINE STYLE */}
                    <footer className="border-t border-white/10 flex justify-center items-stretch w-full bg-[#000000]" style={{ backgroundColor: '#000000' }}>
                        <HatchPattern side="left" />
                        <div className="flex-1 relative z-10 bg-[#000000]" style={{ backgroundColor: '#000000' }}>
                            <div className="max-w-7xl mx-auto px-6 py-20 flex flex-col md:flex-row justify-between items-center gap-12">
                                <div className="flex flex-col items-center md:items-start gap-3">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-full overflow-hidden border border-white/10">
                                            <img src="/logo.png" alt="Penvox" className="w-full h-full object-cover" />
                                        </div>
                                        <span className="font-semibold text-base tracking-tight text-white">Penvox</span>
                                    </div>
                                    <span className="text-white/85 text-[10px] uppercase tracking-[0.2em] font-medium">Built by Hamza Bukhari</span>
                                </div>

                                <div className="flex items-center gap-12 text-xs font-medium uppercase tracking-[0.15em]">
                                    <Link to="/pricing" className="text-white/90 hover:text-white transition-colors">Pricing</Link>
                                    <Link to="/#how-it-works" className="text-white/90 hover:text-white transition-colors">How it works</Link>
                                    <Link to="/login" className="text-white/90 hover:text-white transition-colors">Login</Link>
                                </div>
                            </div>
                            <div className="border-t border-white/5 py-8 text-center bg-white/[0.01]">
                                <div className="flex justify-center gap-6 mb-4 text-[10px] uppercase tracking-widest font-medium text-white/40 md:hidden">
                                    <Link to="/privacy" className="hover:text-white transition-colors">Privacy</Link>
                                    <Link to="/terms" className="hover:text-white transition-colors">Terms</Link>
                                </div>
                                <div className="flex flex-col md:flex-row items-center justify-center gap-4">
                                    <span className="text-[10px] text-white/80 uppercase tracking-[0.3em] font-medium">Penvox &middot; &copy; 2026 &middot; All rights reserved</span>
                                    <div className="hidden md:flex items-center gap-4 text-[10px] uppercase tracking-[0.3em] font-medium text-white/40">
                                        <span className="text-white/10">|</span>
                                        <Link to="/privacy" className="hover:text-white transition-colors">Privacy</Link>
                                        <Link to="/terms" className="hover:text-white transition-colors">Terms</Link>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <HatchPattern side="right" />
                    </footer>
                </div>
            </main>
        </div>
    );
}
