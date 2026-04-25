import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

gsap.registerPlugin(ScrollTrigger);

export default function LandingPage() {
    const pageRef = useRef(null);
    const location = useLocation();
    const { isAuthenticated } = useAuth();
    const [showVerification, setShowVerification] = React.useState(false);

    useEffect(() => {
        if (location.hash && location.hash.includes('type=signup')) {
            setShowVerification(true);
            // Clean up hash
            window.history.replaceState(null, '', window.location.pathname);
        }
        // Fluid GSAP Animations with cubic-bezier
        const customEase = "cubic-bezier(0.32, 0.72, 0, 1)";

        // Initial Hero Reveal
        gsap.fromTo(".hero-tag", 
            { opacity: 0, y: 16 }, 
            { opacity: 1, y: 0, duration: 1, ease: customEase, delay: 0.2 }
        );
        
        gsap.fromTo(".hero-title-line", 
            { opacity: 0, y: 40, filter: "blur(10px)" }, 
            { opacity: 1, y: 0, filter: "blur(0px)", duration: 1.2, stagger: 0.15, ease: customEase, delay: 0.4 }
        );

        gsap.fromTo(".hero-sub", 
            { opacity: 0, y: 20 }, 
            { opacity: 1, y: 0, duration: 1, ease: customEase, delay: 0.8 }
        );

        gsap.fromTo(".hero-cta-group", 
            { opacity: 0, y: 20 }, 
            { opacity: 1, y: 0, duration: 1, ease: customEase, delay: 1 }
        );

        // Scroll Interpolations
        const revealElements = document.querySelectorAll('.scroll-reveal');
        revealElements.forEach((el) => {
            gsap.fromTo(el, 
                { opacity: 0, y: 60, filter: "blur(8px)" },
                { 
                    opacity: 1, 
                    y: 0, 
                    filter: "blur(0px)",
                    duration: 1.2, 
                    ease: customEase,
                    scrollTrigger: {
                        trigger: el,
                        start: "top 85%",
                        toggleActions: "play none none none"
                    }
                }
            );
        });

        // Staggered reveals for cards
        const staggerGroups = document.querySelectorAll('.stagger-group');
        staggerGroups.forEach((group) => {
            const items = group.querySelectorAll('.stagger-item');
            gsap.fromTo(items, 
                { opacity: 0, y: 40, filter: "blur(5px)" },
                { 
                    opacity: 1, 
                    y: 0, 
                    filter: "blur(0px)",
                    duration: 1, 
                    stagger: 0.15,
                    ease: customEase,
                    scrollTrigger: {
                        trigger: group,
                        start: "top 85%",
                        toggleActions: "play none none none"
                    }
                }
            );
        });

        return () => {
            ScrollTrigger.getAll().forEach(t => t.kill());
        };
    }, []);

    // Double-Bezel Card Component
    const PremiumCard = ({ children, className = "" }) => (
        <div className={`rounded-[2rem] p-1.5 bg-white/[0.02] border border-white/5 ${className}`}>
            <div className="rounded-[calc(2rem-0.375rem)] bg-[#0A0A0A]/80 backdrop-blur-2xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.05)] h-full w-full overflow-hidden relative">
                {children}
            </div>
        </div>
    );

    // Premium Nested CTA
    const NestedCTA = ({ text, to, isPrimary = true }) => {
        if (isPrimary) {
            return (
                <Link to={to} className="group flex items-center gap-4 bg-white text-black rounded-full pl-6 pr-2 py-2 hover:scale-[0.98] transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]">
                    <span className="font-medium text-sm tracking-tight">{text}</span>
                    <div className="w-8 h-8 rounded-full bg-black/5 flex items-center justify-center group-hover:translate-x-1 group-hover:-translate-y-[1px] group-hover:scale-105 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]">
                        <iconify-icon icon="solar:arrow-right-up-linear" className="text-black"></iconify-icon>
                    </div>
                </Link>
            );
        }
        return (
            <Link to={to} className="group flex items-center gap-4 bg-white/5 border border-white/10 text-white rounded-full pl-6 pr-2 py-2 hover:bg-white/10 hover:scale-[0.98] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]">
                <span className="font-medium text-sm tracking-tight">{text}</span>
                <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center group-hover:translate-x-1 group-hover:-translate-y-[1px] group-hover:scale-105 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]">
                    <iconify-icon icon="solar:arrow-right-up-linear" className="text-white"></iconify-icon>
                </div>
            </Link>
        );
    };

    return (
        <div className="bg-[#050505] min-h-[100dvh] text-white font-['Plus_Jakarta_Sans',sans-serif] selection:bg-[#3B82F6]/30 selection:text-white" ref={pageRef}>
            
            {/* Ambient Background Glows */}
            <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
                <div className="absolute top-[-20%] left-[-10%] w-[50vw] h-[50vw] rounded-full bg-[#3B82F6]/10 blur-[120px] mix-blend-screen"></div>
                <div className="absolute bottom-[-20%] right-[-10%] w-[60vw] h-[60vw] rounded-full bg-[#7C3FFC]/5 blur-[150px] mix-blend-screen"></div>
                <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPjxyZWN0IHdpZHRoPSI0IiBoZWlnaHQ9IjQiIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wMiIvPjwvc3ZnPg==')] opacity-30"></div>
            </div>

            {/* Floating Nav */}
            <nav className="fixed top-6 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-5xl">
                <div className="rounded-full p-1 bg-white/[0.03] border border-white/10 backdrop-blur-2xl shadow-2xl flex items-center justify-between pl-6 pr-2 py-2">
                    <div className="flex items-center gap-3">
                        <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-[#3B82F6] to-[#7C3FFC] flex items-center justify-center shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)]">
                            <iconify-icon icon="solar:pen-new-square-bold" width="12" className="text-white"></iconify-icon>
                        </div>
                        <span className="font-semibold text-sm tracking-tight">PostGen</span>
                    </div>
                    <div className="flex items-center gap-2">
                        {isAuthenticated ? (
                            <NestedCTA text="Go to App" to="/app/generate" isPrimary={true} />
                        ) : (
                            <>
                                <Link to="/login" className="text-sm text-white/60 hover:text-white px-4 transition-colors">Login</Link>
                                <NestedCTA text="Early Access" to="/signup" isPrimary={true} />
                            </>
                        )}
                    </div>
                </div>
            </nav>

            {showVerification && (
                <div className="fixed top-24 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-md bg-[#3B82F6]/10 border border-[#3B82F6]/30 backdrop-blur-xl p-4 rounded-2xl shadow-2xl flex flex-col items-center animate-bounce">
                    <iconify-icon icon="solar:check-circle-bold" width="32" className="text-[#3B82F6] mb-2"></iconify-icon>
                    <h3 className="text-white font-medium">Email verified successfully</h3>
                    <p className="text-sm text-white/70 mb-4">You can now access your account.</p>
                    {isAuthenticated ? (
                         <Link to="/app/generate" className="bg-[#3B82F6] text-white px-6 py-2 rounded-full text-sm font-medium hover:bg-[#3B82F6]/90 transition-colors">Go to App</Link>
                    ) : (
                         <Link to="/login" className="bg-white text-black px-6 py-2 rounded-full text-sm font-medium hover:bg-white/90 transition-colors">Go to Login</Link>
                    )}
                </div>
            )}

            <main className="relative z-10 flex flex-col">
                
                {/* 🟢 HERO SECTION */}
                <section className="min-h-[100dvh] flex flex-col items-center justify-center pt-32 pb-24 px-4 text-center">
                    <div className="hero-tag rounded-full px-4 py-1.5 bg-white/5 border border-white/10 text-[10px] uppercase tracking-[0.2em] font-medium text-white/70 mb-8 flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-[#3B82F6] animate-pulse"></div>
                        Building in public &middot; Early access
                    </div>
                    
                    <h1 className="text-5xl sm:text-7xl lg:text-8xl font-semibold tracking-[-0.03em] leading-[1.05] mb-8 max-w-5xl">
                        <div className="hero-title-line">Turn ideas into posts.</div>
                        <div className="hero-title-line text-transparent bg-clip-text bg-gradient-to-r from-white via-white/80 to-[#3B82F6]/50">In seconds.</div>
                    </h1>
                    
                    <p className="hero-sub text-lg sm:text-xl text-white/50 max-w-2xl mb-12 font-light leading-relaxed">
                        Write better content for LinkedIn, X, and Reddit using AI &mdash; starting from just an idea or a YouTube link.
                    </p>
                    
                    <div className="hero-cta-group flex flex-col items-center gap-6">
                        {isAuthenticated ? (
                            <NestedCTA text="Go to App" to="/app/generate" isPrimary={true} />
                        ) : (
                            <NestedCTA text="Get Early Access" to="/signup" isPrimary={true} />
                        )}
                        <div className="text-[11px] text-white/40 tracking-[0.05em] flex items-center gap-3">
                            <span>Free to use</span>
                            <div className="w-1 h-1 rounded-full bg-white/20"></div>
                            <span>No credit card</span>
                            <div className="w-1 h-1 rounded-full bg-white/20"></div>
                            <span>Feedback welcome</span>
                        </div>
                    </div>
                </section>

                {/* 🧠 SECTION — WHAT THIS IS & WHY THIS EXISTS */}
                <section className="py-32 px-4 w-full max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-16 lg:gap-24">
                    <PremiumCard className="scroll-reveal min-h-[400px]">
                        <div className="p-10 flex flex-col h-full">
                            <div className="rounded-full px-3 py-1 bg-[#3B82F6]/10 border border-[#3B82F6]/20 text-[10px] uppercase tracking-[0.2em] font-medium text-[#3B82F6] w-max mb-8">
                                What this is
                            </div>
                            <h2 className="text-3xl font-medium tracking-tight mb-8 leading-snug">
                                This is a simple tool I'm building.
                            </h2>
                            <ul className="space-y-6 flex-1 text-white/60 font-light text-lg">
                                <li className="flex items-start gap-4">
                                    <iconify-icon icon="solar:lightbulb-bolt-linear" className="text-[#3B82F6] mt-1 text-xl"></iconify-icon>
                                    <span>Turn rough ideas into clean posts</span>
                                </li>
                                <li className="flex items-start gap-4">
                                    <iconify-icon icon="solar:video-library-linear" className="text-[#3B82F6] mt-1 text-xl"></iconify-icon>
                                    <span>Turn YouTube videos into content</span>
                                </li>
                                <li className="flex items-start gap-4">
                                    <iconify-icon icon="solar:pen-linear" className="text-[#3B82F6] mt-1 text-xl"></iconify-icon>
                                    <span>Write faster without overthinking</span>
                                </li>
                            </ul>
                            <div className="mt-8 pt-8 border-t border-white/10 text-sm text-white/40 italic">
                                Still early. Still improving.
                            </div>
                        </div>
                    </PremiumCard>

                    <PremiumCard className="scroll-reveal min-h-[400px]">
                        <div className="p-10 flex flex-col h-full bg-gradient-to-b from-transparent to-black/50">
                            <div className="rounded-full px-3 py-1 bg-white/5 border border-white/10 text-[10px] uppercase tracking-[0.2em] font-medium text-white/70 w-max mb-8">
                                Why this exists
                            </div>
                            <h2 className="text-3xl font-medium tracking-tight mb-8 leading-snug">
                                Writing content is slow.
                            </h2>
                            <div className="text-lg text-white/60 font-light mb-8 space-y-2">
                                <p>You think too much.</p>
                                <p>You rewrite too much.</p>
                                <p>You delay posting.</p>
                            </div>
                            <div className="flex-1 mt-auto">
                                <div className="p-6 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md">
                                    <p className="text-sm text-white/80 mb-4">This tool removes that friction. You just:</p>
                                    <div className="flex flex-col gap-3 font-medium text-[#3B82F6]">
                                        <div className="flex items-center gap-2">&rarr; Write an idea</div>
                                        <div className="flex items-center gap-2">&rarr; Or paste a link</div>
                                        <div className="flex items-center gap-2">&rarr; Get a post</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </PremiumCard>
                </section>

                {/* 🔄 HOW IT WORKS (Asymmetrical Bento) */}
                <section className="py-32 px-4 w-full max-w-7xl mx-auto">
                    <div className="text-center mb-24 scroll-reveal">
                        <div className="rounded-full px-3 py-1 bg-white/5 border border-white/10 text-[10px] uppercase tracking-[0.2em] font-medium text-white/70 inline-block mb-6">
                            How it works
                        </div>
                        <h2 className="text-4xl sm:text-5xl font-medium tracking-tight">Three steps to publish.</h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 stagger-group">
                        <div className="md:col-span-5 stagger-item">
                            <PremiumCard className="h-full">
                                <div className="p-8 sm:p-12 h-full flex flex-col justify-between min-h-[360px]">
                                    <div>
                                        <div className="text-5xl font-light text-white/20 mb-6">1.</div>
                                        <h3 className="text-2xl font-medium mb-4">Start with anything</h3>
                                        <p className="text-white/50 text-lg leading-relaxed">
                                            Write a raw idea or paste a YouTube link. No structuring required.
                                        </p>
                                    </div>
                                    <div className="mt-8 p-4 rounded-xl bg-white/5 border border-white/10 flex items-center gap-3">
                                        <iconify-icon icon="solar:link-linear" className="text-white/40"></iconify-icon>
                                        <span className="text-white/40 text-sm">youtube.com/watch?v=...</span>
                                    </div>
                                </div>
                            </PremiumCard>
                        </div>
                        
                        <div className="md:col-span-7 stagger-item">
                            <PremiumCard className="h-full">
                                <div className="p-8 sm:p-12 h-full flex flex-col justify-between min-h-[360px] bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyMCIgaGVpZ2h0PSIyMCI+PGNpcmNsZSBjeD0iMiIgY3k9IjIiIHI9IjEiIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSIvPjwvc3ZnPg==')]">
                                    <div>
                                        <div className="text-5xl font-light text-white/20 mb-6">2.</div>
                                        <h3 className="text-2xl font-medium mb-4">Choose your style</h3>
                                        <p className="text-white/50 text-lg leading-relaxed max-w-md">
                                            Select platform, tone, and length. We remember your context for next time.
                                        </p>
                                    </div>
                                    <div className="mt-8 flex gap-3 flex-wrap">
                                        {['LinkedIn', 'Professional', 'Short', 'No Emojis'].map(tag => (
                                            <div key={tag} className="px-4 py-2 rounded-full bg-[#3B82F6]/10 border border-[#3B82F6]/20 text-[#3B82F6] text-sm">
                                                {tag}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </PremiumCard>
                        </div>

                        <div className="md:col-span-12 stagger-item">
                            <PremiumCard>
                                <div className="p-8 sm:p-16 flex flex-col md:flex-row items-center justify-between gap-12 text-center md:text-left relative overflow-hidden">
                                    <div className="absolute right-0 top-0 w-[500px] h-[500px] bg-[#3B82F6]/10 blur-[100px] rounded-full translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>
                                    <div className="relative z-10 max-w-xl">
                                        <div className="text-5xl font-light text-white/20 mb-6">3.</div>
                                        <h3 className="text-3xl font-medium mb-4">Generate instantly</h3>
                                        <p className="text-white/50 text-lg leading-relaxed">
                                            Get a ready-to-post result tailored to the platform. Copy it or tweak it.
                                        </p>
                                    </div>
                                    <div className="relative z-10 w-full md:w-auto">
                                        <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-xl shadow-2xl md:w-[400px]">
                                            <div className="h-2 w-1/3 bg-white/20 rounded-full mb-4"></div>
                                            <div className="h-2 w-full bg-white/10 rounded-full mb-3"></div>
                                            <div className="h-2 w-5/6 bg-white/10 rounded-full mb-3"></div>
                                            <div className="h-2 w-4/6 bg-white/10 rounded-full mb-8"></div>
                                            <div className="flex justify-between items-center border-t border-white/10 pt-4">
                                                <div className="flex gap-2">
                                                    <div className="w-6 h-6 rounded-full bg-white/10"></div>
                                                    <div className="w-16 h-6 rounded-full bg-white/5"></div>
                                                </div>
                                                <div className="bg-[#3B82F6] text-white px-4 py-1.5 rounded-full text-xs font-medium">Copy Post</div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </PremiumCard>
                        </div>
                    </div>
                </section>

                {/* 🌍 PLATFORM SUPPORT & 🚀 FEATURES */}
                <section className="py-32 px-4 w-full max-w-7xl mx-auto">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-24">
                        
                        <div className="scroll-reveal">
                            <div className="rounded-full px-3 py-1 bg-white/5 border border-white/10 text-[10px] uppercase tracking-[0.2em] font-medium text-white/70 inline-block mb-8">
                                Platform Support
                            </div>
                            <h2 className="text-4xl font-medium tracking-tight mb-12">Built for where you live.</h2>
                            <div className="space-y-6">
                                {[
                                    { name: 'LinkedIn', desc: 'Professional, structured posts', icon: 'user-id-linear' },
                                    { name: 'X (Twitter)', desc: 'Short, sharp content', icon: 'letter-linear' },
                                    { name: 'Reddit', desc: 'Natural, community-style writing', icon: 'ghost-linear' }
                                ].map((plat, i) => (
                                    <div key={i} className="flex items-center gap-6 p-6 rounded-2xl bg-white/[0.02] border border-white/5 hover:bg-white/[0.05] transition-colors">
                                        <div className="w-12 h-12 rounded-full bg-[#3B82F6]/10 flex items-center justify-center text-[#3B82F6]">
                                            <iconify-icon icon={`solar:${plat.icon}`} width="24"></iconify-icon>
                                        </div>
                                        <div>
                                            <h4 className="text-xl font-medium mb-1">{plat.name}</h4>
                                            <p className="text-white/50">{plat.desc}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="scroll-reveal">
                            <div className="rounded-full px-3 py-1 bg-white/5 border border-white/10 text-[10px] uppercase tracking-[0.2em] font-medium text-white/70 inline-block mb-8">
                                Features
                            </div>
                            <h2 className="text-4xl font-medium tracking-tight mb-12">Everything you need.</h2>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                {[
                                    { title: 'Idea → Post', desc: 'Turn raw thoughts into structured content.' },
                                    { title: 'YouTube → Post', desc: 'Convert videos into written posts instantly.' },
                                    { title: 'Personal Context', desc: 'Add your niche and audience for better results.' },
                                    { title: 'Save Posts', desc: 'Keep your best content in one organized place.' },
                                    { title: 'Fine Controls', desc: 'Adjust Tone, Length, and Emojis on the fly.' }
                                ].map((feat, i) => (
                                    <div key={i} className="p-6 rounded-2xl bg-white/[0.02] border border-white/5 border-l-2 border-l-transparent hover:border-l-[#3B82F6] transition-all duration-300">
                                        <h4 className="text-lg font-medium mb-2">{feat.title}</h4>
                                        <p className="text-white/40 text-sm leading-relaxed">{feat.desc}</p>
                                    </div>
                                ))}
                            </div>
                        </div>

                    </div>
                </section>

                {/* 💬 SOCIAL PROOF & 💸 PRICING */}
                <section className="py-32 px-4 w-full max-w-4xl mx-auto text-center scroll-reveal">
                    <PremiumCard>
                        <div className="p-12 md:p-24 bg-gradient-to-br from-[#18181B] to-black">
                            <div className="rounded-full px-3 py-1 bg-[#3B82F6]/10 border border-[#3B82F6]/20 text-[10px] uppercase tracking-[0.2em] font-medium text-[#3B82F6] inline-block mb-8">
                                Free For Now
                            </div>
                            <h2 className="text-4xl md:text-5xl font-medium tracking-tight mb-8">
                                No limits. No hidden pricing.
                            </h2>
                            <div className="text-xl text-white/60 font-light mb-12 max-w-2xl mx-auto space-y-6">
                                <p>This product is currently free while I'm building it.</p>
                                <p>At some point, I may introduce paid plans — but early users will always get benefits.</p>
                                <p className="text-sm italic text-white/40 mt-8">
                                    Still early — but already useful. No fake testimonials here. If you try it and it helps you, I'd love to hear your feedback.
                                </p>
                            </div>
                            <div className="flex justify-center">
                                {isAuthenticated ? (
                                    <NestedCTA text="Go to App" to="/app/generate" isPrimary={true} />
                                ) : (
                                    <NestedCTA text="Try it free" to="/signup" isPrimary={true} />
                                )}
                            </div>
                        </div>
                    </PremiumCard>
                </section>

                {/* 🎯 FINAL CTA */}
                <section className="py-40 px-4 text-center relative scroll-reveal">
                    <div className="absolute inset-0 flex justify-center items-center pointer-events-none z-0">
                        <div className="w-[800px] h-[400px] bg-[#3B82F6]/20 blur-[150px] rounded-[100%] opacity-50"></div>
                    </div>
                    <div className="relative z-10">
                        <h2 className="text-6xl md:text-8xl font-semibold tracking-[-0.03em] mb-8">
                            Stop thinking.<br />
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#3B82F6] to-[#7C3FFC]">Start posting.</span>
                        </h2>
                        <p className="text-xl text-white/50 font-light mb-12">
                            Build your content faster — without overthinking.
                        </p>
                        <div className="flex justify-center">
                            {isAuthenticated ? (
                                <NestedCTA text="Create your first post" to="/app/generate" isPrimary={true} />
                            ) : (
                                <NestedCTA text="Create your first post" to="/signup" isPrimary={true} />
                            )}
                        </div>
                    </div>
                </section>

            </main>

            {/* 🧾 FOOTER */}
            <footer className="relative z-10 border-t border-white/10 bg-black/50 backdrop-blur-xl">
                <div className="max-w-7xl mx-auto px-6 py-12 flex flex-col md:flex-row justify-between items-center gap-8">
                    <div className="flex flex-col items-center md:items-start gap-2">
                        <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center">
                                <iconify-icon icon="solar:pen-new-square-bold" width="12" className="text-white"></iconify-icon>
                            </div>
                            <span className="font-medium text-sm">PostGen</span>
                        </div>
                        <span className="text-white/40 text-xs">Built by a developer, for creators</span>
                    </div>
                    
                    <div className="flex items-center gap-8 text-sm text-white/60">
                        <Link to="/" className="hover:text-white transition-colors">Features</Link>
                        <Link to="/" className="hover:text-white transition-colors">How it works</Link>
                        {isAuthenticated ? (
                             <Link to="/app/generate" className="hover:text-white transition-colors">Go to App</Link>
                        ) : (
                             <Link to="/login" className="hover:text-white transition-colors">Login</Link>
                        )}
                    </div>
                </div>
                <div className="border-t border-white/5 py-6 text-center">
                    <span className="text-[11px] text-white/30 uppercase tracking-widest">If you find this useful, share it.</span>
                </div>
            </footer>

        </div>
    );
}
