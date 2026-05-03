import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PixelBlast from '../components/PixelBlast';
import Navbar from '../components/Navbar';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '../lib/utils';
import { HeroVideoDialog } from '../components/ui/hero-video-dialog';
import { Badge } from '../components/ui/badge';
import { Cover } from '../components/ui/cover';
import ReminderCarousel from '../components/ReminderCarousel';
import AnimatedUiBlock from '../components/AnimatedUiBlock';
import WritingAnimation from '../components/WritingAnimation';
import YouTubePostTransform from '../components/YouTubePostTransform';
import BrandVoicePulse from '../components/BrandVoicePulse';
import SmartControlSliders from '../components/SmartControlSliders';

gsap.registerPlugin(ScrollTrigger);

const HatchPattern = ({ side = 'left' }) => (
    <div className={`w-4 sm:w-6 md:w-8 lg:w-12 self-stretch relative overflow-hidden ${side === 'right' ? 'border-l' : 'border-r'} border-white/15 pointer-events-none bg-[#000000] [transform:translateZ(0)]`}>
        <div className={`w-[120px] sm:w-[140px] md:w-[162px] ${side === 'right' ? 'right-[-40px] sm:right-[-50px] md:right-[-58px]' : 'left-[-40px] sm:left-[-50px] md:left-[-58px]'} top-[-120px] absolute flex flex-col justify-start items-start opacity-15 will-change-transform`}>
            {Array.from({ length: 60 }).map((_, i) => (
                <div key={i} className="self-stretch h-3 sm:h-4 rotate-[-45deg] origin-top-left outline outline-[0.5px] outline-white outline-offset-[-0.25px]"></div>
            ))}
        </div>
    </div>
);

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

        gsap.fromTo(".hero-title",
            { opacity: 0, y: 40 },
            { opacity: 1, y: 0, duration: 1.2, ease: customEase, delay: 0.4 }
        );

        gsap.fromTo(".hero-sub",
            { opacity: 0, y: 20 },
            { opacity: 1, y: 0, duration: 1, ease: customEase, delay: 0.8 }
        );

        gsap.fromTo(".hero-cta-group",
            { opacity: 0, y: 20 },
            { opacity: 1, y: 0, duration: 1, ease: customEase, delay: 1 }
        );

        // Scroll Interpolations - Optimized for Stability
        const revealElements = document.querySelectorAll('.scroll-reveal');
        revealElements.forEach((el) => {
            if (!el) return;
            gsap.fromTo(el,
                { opacity: 0, y: 40 },
                {
                    opacity: 1,
                    y: 0,
                    duration: 1.2,
                    ease: customEase,
                    clearProps: "transform,opacity",
                    scrollTrigger: {
                        trigger: el,
                        start: "top 88%",
                        toggleActions: "play none none none",
                        invalidateOnRefresh: true,
                        fastScrollEnd: true
                    }
                }
            );
        });

        // Staggered reveals for cards - Reduced offset and removed blur to prevent glitching
        const staggerGroups = document.querySelectorAll('.stagger-group');
        staggerGroups.forEach((group) => {
            const items = group.querySelectorAll('.stagger-item');
            gsap.fromTo(items,
                { opacity: 0, y: 25 },
                {
                    opacity: 1,
                    y: 0,
                    duration: 1,
                    stagger: 0.1,
                    ease: customEase,
                    clearProps: "transform,opacity",
                    scrollTrigger: {
                        trigger: group,
                        start: "top 88%",
                        toggleActions: "play none none none",
                        invalidateOnRefresh: true
                    }
                }
            );
        });

        // Force black background on mount
        document.body.style.backgroundColor = '#000000';
        document.documentElement.style.backgroundColor = '#000000';

        return () => {
            ScrollTrigger.getAll().forEach(t => t.kill());
        };
    }, []);

    // Double-Bezel Card Component - Hardened for performance
    const PremiumCard = ({ children, className = "" }) => (
        <div className={`rounded-[2rem] p-1.5 bg-white/[0.02] border border-white/5 will-change-transform isolate ${className}`}>
            <div className="rounded-[calc(2rem-0.375rem)] bg-[#080808]/90 backdrop-blur-2xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.05)] h-full w-full overflow-hidden relative [backface-visibility:hidden] [transform:translateZ(0)]">
                {children}
            </div>
        </div>
    );

    const CollaborateButton = ({ className, text = "Get early access", to = "/signup" }) => (
        <Link
            to={to}
            className={cn(
                "relative inline-flex items-center text-sm font-medium rounded-full ps-6 pe-16 group transition-all duration-500 w-fit overflow-hidden bg-white text-black hover:bg-white/90 py-3",
                className
            )}
        >
            <span className="relative z-10 transition-opacity duration-500">
                {text}
            </span>
            <div className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-black text-white rounded-full flex items-center justify-center transition-all duration-500 group-hover:right-[calc(100%-44px)] group-hover:rotate-45">
                <ArrowUpRight size={20} />
            </div>
        </Link>
    );

    // Premium Nested CTA
    const NestedCTA = ({ text, to, isPrimary = true }) => {
        if (isPrimary) {
            return (
                <Link to={to} className="group flex items-center gap-4 bg-white text-black rounded-full pl-6 pr-2 py-2 hover:scale-[0.98] transition-[background-color,transform] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]">
                    <span className="font-medium text-sm tracking-tight">{text}</span>
                    <div className="w-8 h-8 rounded-full bg-black/5 flex items-center justify-center group-hover:translate-x-1 group-hover:-translate-y-[1px] group-hover:scale-105 transition-[background-color,transform] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]">
                        <iconify-icon icon="solar:arrow-right-up-linear" className="text-black"></iconify-icon>
                    </div>
                </Link>
            );
        }
        return (
            <Link to={to} className="group flex items-center gap-4 bg-white/5 border border-white/10 text-white rounded-full pl-6 pr-2 py-2 hover:bg-white/10 hover:scale-[0.98] transition-[background-color,transform] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]">
                <span className="font-medium text-sm tracking-tight">{text}</span>
                <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center group-hover:translate-x-1 group-hover:-translate-y-[1px] group-hover:scale-105 transition-[background-color,transform] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]">
                    <iconify-icon icon="solar:arrow-right-up-linear" className="text-white"></iconify-icon>
                </div>
            </Link>
        );
    };

    return (
        <div className="!bg-[#000000] min-h-[100dvh] text-white font-['Plus_Jakarta_Sans',sans-serif] selection:bg-[#3B82F6]/30 selection:text-white" ref={pageRef} style={{ backgroundColor: '#000000' }}>

            {/* Ambient Background Grid Noise Only - REMOVED TO FIX WHITE SCREEN */}
            <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden bg-[#000000]">
            </div>

            {/* Floating Nav */}
            <Navbar />

            {showVerification && (
                <div className="fixed top-24 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-md bg-[#3B82F6]/10 border border-[#3B82F6]/30 backdrop-blur-xl p-4 rounded-2xl shadow-2xl flex flex-col items-center animate-bounce">
                    <iconify-icon icon="solar:check-circle-bold" width="32" className="text-[#3B82F6] mb-2"></iconify-icon>
                    <h3 className="text-white font-medium">Email verified successfully</h3>
                    <p className="text-sm text-white mb-4">You can now access your account.</p>
                    {isAuthenticated ? (
                        <Link to="/app/generate" className="bg-[#3B82F6] text-white px-6 py-2 rounded-full text-sm font-medium hover:bg-[#3B82F6]/90 transition-colors">Go to App</Link>
                    ) : (
                        <Link to="/login" className="bg-white text-black px-6 py-2 rounded-full text-sm font-medium hover:bg-white/90 transition-colors">Go to Login</Link>
                    )}
                </div>
            )}

            <main className="relative z-10 flex flex-col items-center w-full bg-[#000000]" style={{ backgroundColor: '#000000' }}>
                <div className="w-full max-w-[1400px] relative border-x border-white/20 flex flex-col min-h-screen bg-[#000000]" style={{ backgroundColor: '#000000' }}>
                    {/* Vertical Boundary Lines */}
                    <div className="absolute left-0 top-0 bottom-0 w-[1px] bg-gradient-to-b from-white/20 via-white/10 to-white/20 z-0"></div>
                    <div className="absolute right-0 top-0 bottom-0 w-[1px] bg-gradient-to-b from-white/20 via-white/10 to-white/20 z-0"></div>

                    {/* Editorial Side Labels */}
                    <div className="hidden xl:block absolute left-[-45px] top-[30dvh] -rotate-90 origin-right text-[10px] uppercase tracking-[0.5em] text-white/25 whitespace-nowrap font-medium pointer-events-none">
                        Penvox Editorial &middot; Vol. 01
                    </div>
                    <div className="hidden xl:block absolute right-[-45px] top-[60dvh] rotate-90 origin-left text-[10px] uppercase tracking-[0.5em] text-white/25 whitespace-nowrap font-medium pointer-events-none">
                        AI Content Engine &middot; 2026
                    </div>


                    {/* 🟢 HERO SECTION */}
                    <section className="relative min-h-[100dvh] flex justify-center items-stretch w-full overflow-hidden bg-[#000000]" style={{ backgroundColor: '#000000' }}>
                        <HatchPattern side="left" />
                        <div className="flex-1 flex flex-col items-center px-4 pt-48 pb-24 text-center relative z-10">
                            <div
                                className="absolute inset-0 z-0 opacity-100"
                                style={{
                                    maskImage: 'radial-gradient(circle at center, transparent 0%, black 100%)',
                                    WebkitMaskImage: 'radial-gradient(circle at center, transparent 0%, black 100%)'
                                }}
                            >
                                <PixelBlast
                                    className="w-full h-full"
                                    variant="square"
                                    pixelSize={3}
                                    color="#3B82F6"
                                    patternScale={2.5}
                                    patternDensity={0.9}
                                    pixelSizeJitter={0}
                                    enableRipples
                                    rippleSpeed={0.4}
                                    rippleThickness={0.12}
                                    rippleIntensityScale={1.5}
                                    liquid
                                    liquidStrength={0.12}
                                    liquidRadius={1.2}
                                    liquidWobbleSpeed={5}
                                    speed={0.75}
                                    edgeFade={0.12}
                                    transparent
                                />
                            </div>

                            {/* Deep Background Depth Bloom */}
                            <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_center,rgba(0,0,0,0.6)_0%,transparent_100%)] pointer-events-none"></div>

                            <div className="relative z-10 flex flex-col items-center pointer-events-auto w-full pt-20">
                                <div className="hero-tag px-[14px] py-[6px] bg-white/5 shadow-[0px_0px_0px_4px_rgba(255,255,255,0.02)] overflow-hidden rounded-[90px] flex justify-start items-center gap-[8px] border border-white/10 backdrop-blur-md mb-8">
                                    <div className="w-1.5 h-1.5 rounded-full bg-[#3B82F6] animate-pulse"></div>
                                    <div className="text-center flex justify-center flex-col text-white text-[10px] uppercase tracking-[0.2em] font-medium leading-3 font-sans">
                                        AI Content Engine
                                    </div>
                                </div>

                                <h1 className="hero-title text-3xl sm:text-6xl md:text-7xl lg:text-8xl font-bold tracking-[-0.04em] leading-[1.3] sm:leading-[1.1] mb-8 max-w-5xl text-white relative z-20 py-4 sm:py-10 px-2 sm:px-0">
                                    Turn ideas into <br className="hidden sm:block" /> <Cover className="text-blue-500 py-1 sm:py-0 leading-tight whitespace-nowrap">high&#8209;performing&nbsp;posts.</Cover>
                                </h1>

                                <p className="hero-sub text-lg sm:text-xl text-white max-w-2xl mb-12 font-light leading-relaxed">
                                    Create content for LinkedIn, X, and Reddit from an idea or a YouTube link.
                                </p>

                                <div className="hero-cta-group flex flex-col items-center gap-6">
                                    {isAuthenticated ? (
                                        <CollaborateButton className="hero-cta" to="/app/generate" text="Go to App" />
                                    ) : (
                                        <CollaborateButton className="hero-cta" text="Get Early Access" />
                                    )}
                                    <p className="text-white/20 text-[9px] uppercase tracking-widest font-medium">Free to use &bull; No credit card required</p>
                                </div>


                                <div className="mt-20 w-full max-w-7xl px-4 scroll-reveal will-change-transform">
                                    <HeroVideoDialog
                                        animationStyle="from-center"
                                        videoSrc="/penvox.mp4"
                                        thumbnailSrc="/generation post screen.png"
                                        thumbnailAlt="Penvox Demo"
                                    />
                                </div>
                            </div>
                        </div>
                        <HatchPattern side="right" />
                    </section>

                    {/* 🧠 SECTION — WHAT THIS IS & WHY THIS EXISTS */}
                    <section className="border-t border-white/10 flex justify-center items-stretch w-full bg-[#000000]" style={{ backgroundColor: '#000000' }}>
                        <HatchPattern side="left" />
                        <div className="flex-1 py-32 px-6 sm:px-12 relative z-10 bg-[#000000]" style={{ backgroundColor: '#000000' }}>
                            <div className="max-w-6xl mx-auto">
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-px bg-white/10 rounded-[2.5rem] overflow-hidden border border-white/10 shadow-2xl">

                                    {/* Problem Side */}
                                    <div className="p-12 sm:p-16 bg-[#080808] relative group overflow-hidden">
                                        <div className="absolute inset-0 bg-gradient-to-br from-red-500/[0.03] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
                                        <div className="relative z-10 h-full flex flex-col">
                                            <Badge variant="outline" className="w-max px-3 py-1 text-[10px] uppercase tracking-[0.2em] font-medium border-red-500/20 bg-red-500/5 text-red-400 mb-8">
                                                The Problem
                                            </Badge>
                                            <h2 className="text-4xl font-bold tracking-tight mb-10 text-white leading-tight">
                                                Writing content <br /> takes <span className="text-red-500/80">too much time.</span>
                                            </h2>

                                            <p className="text-white/60 text-lg font-light mb-8 leading-relaxed">
                                                Most people do not struggle with ideas. They struggle with turning those ideas into polished posts.
                                            </p>

                                            <div className="space-y-6 mb-12">
                                                {[
                                                    { text: 'Rewriting for each platform', icon: 'pen-new-square-bold' },
                                                    { text: 'Formatting and adjusting tone', icon: 'settings-minimalistic-bold' },
                                                    { text: 'Slowing down your consistency', icon: 'history-bold' }
                                                ].map((item, i) => (
                                                    <div key={i} className="flex items-center gap-4 group/item">
                                                        <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center text-red-500/40 group-hover/item:text-red-500 transition-colors">
                                                            <iconify-icon icon={`solar:${item.icon}`} width="20"></iconify-icon>
                                                        </div>
                                                        <span className="text-lg text-white/50 font-light group-hover/item:text-white/80 transition-colors">{item.text}</span>
                                                    </div>
                                                ))}
                                            </div>

                                            <div className="mt-auto pt-10 border-t border-white/5">
                                                <p className="text-sm text-white/50 font-light leading-relaxed">
                                                    You start with a thought, then spend time rewriting, formatting, and adjusting tone. That slows you down and makes consistency harder than it should be.
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Solution Side */}
                                    <div className="p-12 sm:p-16 bg-[#0a0a0a] relative group overflow-hidden">
                                        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/[0.05] to-transparent opacity-100 group-hover:scale-110 transition-transform duration-1000"></div>
                                        <div className="relative z-10 h-full flex flex-col">
                                            <Badge variant="outline" className="w-max px-3 py-1 text-[10px] uppercase tracking-[0.2em] font-medium border-blue-500/30 bg-blue-500/10 text-blue-400 mb-8">
                                                The Solution
                                            </Badge>
                                            <h2 className="text-4xl font-bold tracking-tight mb-10 text-white leading-tight">
                                                Penvox removes <br /> <Cover className="text-blue-500">the friction.</Cover>
                                            </h2>

                                            <p className="text-white/70 text-lg font-light mb-8 leading-relaxed">
                                                Give Penvox an idea or a YouTube link, and it turns it into structured social content in seconds.
                                            </p>

                                            <div className="space-y-6 mb-12">
                                                {[
                                                    { text: 'No blank page or endless rewriting', icon: 'magic-stick-bold' },
                                                    { text: 'Structured social content in seconds', icon: 'check-circle-bold' },
                                                    { text: 'No need to manually adapt every post', icon: 'globus-bold' }
                                                ].map((item, i) => (
                                                    <div key={i} className="flex items-center gap-4 group/item">
                                                        <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-500 group-hover/item:scale-110 transition-transform">
                                                            <iconify-icon icon={`solar:${item.icon}`} width="20"></iconify-icon>
                                                        </div>
                                                        <span className="text-lg text-white font-light">{item.text}</span>
                                                    </div>
                                                ))}
                                            </div>

                                            <div className="mt-auto p-6 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl relative overflow-hidden group/box">
                                                <div className="absolute inset-0 bg-blue-500/[0.02] translate-x-full group-hover/box:translate-x-0 transition-transform duration-700"></div>
                                                <div className="flex flex-col gap-3 font-medium text-white/90 text-sm relative z-10">
                                                    <div className="flex items-center gap-3"><span className="text-blue-500 font-bold">01</span> Add an idea or paste a link</div>
                                                    <div className="flex items-center gap-3"><span className="text-blue-500 font-bold">02</span> Choose your tone and length</div>
                                                    <div className="flex items-center gap-3"><span className="text-blue-500 font-bold">03</span> Get a post ready to publish</div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                </div>
                            </div>
                        </div>
                        <HatchPattern side="right" />
                    </section>

                    {/* 🔄 HOW IT WORKS (Modern Bento Grid) */}
                    <section id="how-it-works" className="border-t border-white/10 flex justify-center items-stretch w-full bg-[#000000]" style={{ backgroundColor: '#000000' }}>
                        <HatchPattern side="left" />
                        <div className="flex-1 py-32 px-4 sm:px-12 relative z-10 bg-[#000000]" style={{ backgroundColor: '#000000' }}>
                            <div className="max-w-7xl mx-auto flex flex-col gap-20">
                                <div className="flex flex-col gap-6 items-center justify-center max-w-3xl mx-auto text-center scroll-reveal">
                                    <Badge variant="outline" className="px-4 py-1.5 h-auto text-[10px] uppercase tracking-[0.2em] font-medium border-white/10 bg-white/5 text-white">
                                        How It Works
                                    </Badge>
                                    <h2 className="text-4xl md:text-6xl font-bold tracking-tight text-white leading-[1.1]">
                                        Turn raw input into <Cover className="text-blue-500">ready-to-post</Cover> content
                                    </h2>
                                    <p className="text-white/50 text-lg font-light max-w-xl mx-auto">
                                        Penvox keeps the process simple from start to finish.
                                    </p>
                                </div>

                                <div className="grid grid-cols-12 gap-5">
                                    {/* Main Feature - Shadcn components */}
                                    <div className="lg:col-span-4 col-span-12 scroll-reveal">
                                        <div className="rounded-[2rem] border border-white/10 bg-white/[0.02] h-full flex flex-col overflow-hidden group hover:bg-white/[0.04] transition-colors duration-500">
                                            <div className="bg-white/[0.03] p-10 relative min-h-[280px] flex items-center justify-center overflow-hidden">
                                                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.1)_0%,transparent_70%)] opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
                                                <div className="w-full relative z-10">
                                                    <ReminderCarousel />
                                                </div>
                                            </div>
                                            <div className="flex flex-col gap-3 p-10 border-t border-white/10 bg-[#080808]/40 backdrop-blur-sm flex-1">
                                                <h3 className="text-2xl font-medium text-white tracking-tight">
                                                    Idea to post
                                                </h3>
                                                <p className="text-white/70 font-light leading-relaxed">
                                                    Turn a simple thought into a structured post built for social media.
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Large Feature - UI Blocks */}
                                    <div className="lg:col-span-8 col-span-12 scroll-reveal">
                                        <div className="rounded-[2rem] border border-white/10 bg-white/[0.02] h-full flex flex-col overflow-hidden group hover:bg-white/[0.04] transition-colors duration-500">
                                            <div className="bg-white/[0.03] relative min-h-[320px] flex items-center justify-center overflow-hidden group/img">
                                                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.1)_0%,transparent_70%)] opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
                                                <div className="w-full h-full relative z-10">
                                                    <WritingAnimation />
                                                </div>
                                            </div>
                                            <div className="flex flex-col gap-3 p-10 border-t border-white/10 bg-[#080808]/40 backdrop-blur-sm flex-1">
                                                <h3 className="text-2xl font-medium text-white tracking-tight">
                                                    YouTube to post
                                                </h3>
                                                <p className="text-white/70 font-light leading-relaxed max-w-2xl">
                                                    Convert video content into clear, engaging posts without starting from scratch.
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Bottom Grid Row */}
                                    <div className="lg:col-span-4 col-span-12 scroll-reveal">
                                        <div className="rounded-[2rem] border border-white/10 bg-white/[0.02] h-full flex flex-col overflow-hidden group hover:bg-white/[0.04] transition-colors duration-500">
                                            <div className="p-10 bg-white/[0.03] flex-1 flex items-center justify-center min-h-[240px] relative overflow-hidden">
                                                <div className="absolute inset-0 bg-grid-white/[0.02] [mask-image:radial-gradient(ellipse_at_center,transparent_20%,black)]"></div>
                                                <div className="relative z-10 flex gap-6 transform group-hover:-translate-y-2 transition-transform duration-500">
                                                    {/* LinkedIn */}
                                                    <div className="size-20 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center backdrop-blur-xl group/icon hover:border-[#0A66C2]/50 transition-colors">
                                                        <svg className="size-10 text-[#0A66C2]" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                                                            <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                                                        </svg>
                                                    </div>
                                                    {/* X (Twitter) */}
                                                    <div className="size-20 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center backdrop-blur-xl group/icon hover:border-white/50 transition-colors">
                                                        <svg className="size-10 text-white" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                                                            <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932 6.064-6.932zm-1.292 19.49h2.039L6.486 3.24H4.298l13.311 17.403z" />
                                                        </svg>
                                                    </div>
                                                    {/* Reddit */}
                                                    <div className="size-20 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center backdrop-blur-xl group/icon hover:border-[#FF4500]/50 transition-colors">
                                                        <svg className="size-10 text-[#FF4500]" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                                                            <path d="M24 11.5c0-1.654-1.346-3-3-3-.735 0-1.404.267-1.923.71-.21-.013-.42-.021-.632-.021-2.094 0-4.086.58-5.698 1.625l1.394-3.415 4.316.945c.018 1.104.912 2 2.003 2 1.105 0 2-.895 2-2s-.895-2-2-2c-.857 0-1.583.541-1.87 1.296l-4.782-1.047c-.207-.046-.421.045-.523.23l-1.83 4.484c-1.745-.968-3.79-1.534-5.99-1.534-.213 0-.424.008-.633.021-.52-.443-1.189-.71-1.924-.71-1.654 0-3 1.346-3 3 0 .867.37 1.647 1 2.203v.297c0 3.86 4.701 7 10.5 7s10.5-3.14 10.5-7v-.297c.63-.556 1-1.336 1-2.203zm-17.5 1c0-.828.672-1.5 1.5-1.5s1.5.672 1.5 1.5-.672 1.5-1.5 1.5-1.5-.672-1.5-1.5zm10.15 6c-1.314 1.313-3.454 1.5-4.15 1.5s-2.836-.187-4.15-1.5c-.195-.195-.195-.512 0-.707s.512-.195.707 0c1.021 1.022 2.651 1.207 3.443 1.207.791 0 2.422-.185 3.443-1.207.195-.195.512-.195.707 0s.195.512 0 .707zm.85-4.5c-.828 0-1.5-.672-1.5-1.5s.672-1.5 1.5-1.5 1.5.672 1.5 1.5-.672 1.5-1.5 1.5z" />
                                                        </svg>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex flex-col gap-3 p-10 border-t border-white/10 bg-[#080808]/40 backdrop-blur-sm">
                                                <h3 className="text-xl font-medium text-white">
                                                    Choose your style
                                                </h3>
                                                <p className="text-sm text-white/70 font-light leading-relaxed">
                                                    Adjust tone, length, and formatting to match your voice.
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="lg:col-span-8 col-span-12 scroll-reveal">
                                        <div className="rounded-[2rem] border border-white/10 bg-white/[0.02] h-full flex flex-col overflow-hidden group hover:bg-white/[0.04] transition-colors duration-500">
                                            <div className="bg-white/[0.03] relative min-h-[240px] flex items-center justify-center overflow-hidden">
                                                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.1)_0%,transparent_70%)] opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
                                                <div className="w-full h-full relative z-10">
                                                    <YouTubePostTransform />
                                                </div>
                                            </div>
                                            <div className="flex flex-col gap-3 p-10 border-t border-white/10 bg-[#080808]/40 backdrop-blur-sm">
                                                <h3 className="text-xl font-medium text-white">
                                                    Save and reuse
                                                </h3>
                                                <p className="text-sm text-white/70 font-light leading-relaxed">
                                                    Keep your posts organized and ready whenever you need them.
                                                </p>
                                            </div>
                                        </div>
                                    </div>



                                    {/* Full Control Block (Wide) */}
                                    <div className="col-span-12 scroll-reveal">
                                        <div className="rounded-[2rem] border border-white/10 bg-white/[0.02] h-full flex flex-col md:flex-row overflow-hidden group hover:bg-white/[0.04] transition-colors duration-500">
                                            <div className="p-10 bg-white/[0.03] flex-1 flex items-center justify-center min-h-[200px] relative">
                                                <SmartControlSliders />
                                            </div>
                                            <div className="flex flex-col gap-3 p-10 border-t md:border-t-0 md:border-l border-white/10 bg-[#080808]/40 backdrop-blur-sm md:w-[40%]">
                                                <h3 className="text-2xl font-medium text-white tracking-tight">
                                                    Platform-specific focus
                                                </h3>
                                                <p className="text-white/70 font-light leading-relaxed">
                                                    Penvox ensures your content matches the unique style of LinkedIn, X, and Reddit automatically.
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <HatchPattern side="right" />
                    </section>

                    {/* 🌍 PLATFORM SUPPORT & 🚀 FEATURES */}
                    <section id="features" className="border-t border-white/10 flex justify-center items-stretch w-full bg-[#000000]" style={{ backgroundColor: '#000000' }}>
                        <HatchPattern side="left" />
                        <div className="flex-1 py-32 px-6 sm:px-12 relative z-10 bg-[#000000]" style={{ backgroundColor: '#000000' }}>
                            <div className="flex flex-col items-center max-w-5xl mx-auto">

                                {/* Features Grid - Centered */}
                                <div className="w-full scroll-reveal">
                                    <div className="flex flex-col gap-8 items-center text-center">
                                        <div>
                                            <Badge variant="outline" className="px-4 py-1.5 h-auto text-[10px] uppercase tracking-[0.2em] font-medium border-white/10 bg-white/5 text-white mb-6">
                                                Features
                                            </Badge>
                                            <h2 className="text-4xl sm:text-5xl font-bold tracking-tight mb-4 text-white leading-tight">
                                                Everything <Cover className="text-blue-500">you need</Cover> to create better posts.
                                            </h2>
                                            <p className="text-white/50 text-lg font-light mb-12">
                                                Built to help creators move faster without losing quality.
                                            </p>
                                        </div>

                                        <div className="flex flex-col gap-6 w-full">
                                            {/* Top Row: 3 items */}
                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
                                                {[
                                                    { title: 'Multi-platform generation', desc: 'Create content tailored for LinkedIn, X, and Reddit.', icon: 'globus-linear' },
                                                    { title: 'YouTube transcript extraction', desc: 'Turn video content into post ideas and written content.', icon: 'videocamera-record-linear' },
                                                    { title: 'Smart content structure', desc: 'Generate posts that feel organized, readable, and platform-ready.', icon: 'checklist-minimalistic-linear' },
                                                ].map((feat, i) => (
                                                    <div
                                                        key={i}
                                                        className="group p-8 rounded-[1.5rem] bg-white/[0.02] border border-white/5 hover:border-blue-500/30 transition-all duration-500 hover:bg-white/[0.04] flex flex-col items-center text-center gap-4"
                                                    >
                                                        <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center text-white/40 group-hover:bg-blue-500/10 group-hover:text-blue-500 transition-all duration-500">
                                                            <iconify-icon icon={`solar:${feat.icon}`} width="24"></iconify-icon>
                                                        </div>
                                                        <div>
                                                            <h4 className="text-lg font-medium mb-2 text-white transition-colors">{feat.title}</h4>
                                                            <p className="text-sm text-white/40 font-light leading-relaxed group-hover:text-white/60 transition-colors">{feat.desc}</p>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>

                                            {/* Bottom Row: 3 items */}
                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
                                                {[
                                                    { title: 'Tone and length control', desc: 'Match your brand voice with simple content controls.', icon: 'settings-minimalistic-linear' },
                                                    { title: 'Saved content library', desc: 'Store and manage your generated posts in one place.', icon: 'inbox-archive-linear' },
                                                    { title: 'Fast and reliable', desc: 'Built for quick generation with a fallback system for consistent output.', icon: 'bolt-linear' }
                                                ].map((feat, i) => (
                                                    <div
                                                        key={i}
                                                        className="group p-8 rounded-[1.5rem] bg-white/[0.02] border border-white/5 hover:border-blue-500/30 transition-all duration-500 hover:bg-white/[0.04] flex flex-col items-center text-center gap-4"
                                                    >
                                                        <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center text-white/40 group-hover:bg-blue-500/10 group-hover:text-blue-500 transition-all duration-500">
                                                            <iconify-icon icon={`solar:${feat.icon}`} width="24"></iconify-icon>
                                                        </div>
                                                        <div>
                                                            <h4 className="text-lg font-medium mb-2 text-white transition-colors">{feat.title}</h4>
                                                            <p className="text-sm text-white/40 font-light leading-relaxed group-hover:text-white/60 transition-colors">{feat.desc}</p>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                            </div>
                        </div>
                        <HatchPattern side="right" />
                    </section>

                    <section className="border-t border-white/10 flex justify-center items-stretch w-full scroll-reveal bg-[#000000]" style={{ backgroundColor: '#000000' }}>
                        <HatchPattern side="left" />
                        <div className="flex-1 py-32 px-6 sm:px-12 relative z-10 bg-[#000000]" style={{ backgroundColor: '#000000' }}>
                            <div className="max-w-4xl mx-auto text-center">
                                <Badge variant="outline" className="px-4 py-1.5 h-auto text-[10px] uppercase tracking-[0.2em] font-medium border-white/10 bg-white/5 text-white mb-8">
                                    Why Penvox
                                </Badge>
                                <h2 className="text-4xl sm:text-6xl font-bold tracking-tight mb-8 text-white">Built for creators who want <Cover className="text-blue-500">speed and quality.</Cover></h2>
                                <p className="text-xl text-white/70 font-light mb-10 leading-relaxed">
                                    Penvox is not just a generator. It is a content system that helps you stay consistent.
                                </p>
                                <p className="text-lg text-white/40 font-light mb-16 leading-relaxed max-w-3xl mx-auto">
                                    Whether you are building in public, growing a personal brand, or managing content for clients, Penvox gives you a faster way to turn ideas into posts that feel intentional.
                                </p>
                            </div>
                        </div>
                        <HatchPattern side="right" />
                    </section>

                    <section className="border-t border-white/10 flex justify-center items-stretch w-full scroll-reveal bg-[#000000]" style={{ backgroundColor: '#000000' }}>
                        <HatchPattern side="left" />
                        <div className="flex-1 py-32 px-6 sm:px-12 text-center relative z-10 bg-[#000000]" style={{ backgroundColor: '#000000' }}>
                            <div className="rounded-full px-3 py-1 bg-white/5 border border-white/10 text-[10px] uppercase tracking-[0.2em] font-medium text-white inline-block mb-8">
                                Made For Creators
                            </div>
                            <h2 className="text-4xl sm:text-5xl font-bold tracking-tight mb-6 text-white">For anyone who wants to post <Cover className="text-blue-500">more consistently.</Cover></h2>
                            <p className="text-xl text-white font-light mb-4">
                                Perfect for creators, freelancers, founders, marketers, and agencies.
                            </p>
                            <p className="text-lg text-white/50 font-light max-w-3xl mx-auto mb-12">
                                If you need to publish regularly but do not want to spend hours writing every post, Penvox is built for you.
                            </p>
                        </div>
                        <HatchPattern side="right" />
                    </section>

                    <section id="pricing" className="border-t border-white/10 flex justify-center items-stretch w-full scroll-reveal bg-[#000000]" style={{ backgroundColor: '#000000' }}>
                        <HatchPattern side="left" />
                        <div className="flex-1 py-32 px-6 sm:px-12 relative z-10 bg-[#000000]" style={{ backgroundColor: '#000000' }}>
                            <div className="max-w-5xl mx-auto">
                                <div className="text-center mb-20">
                                    <Badge variant="outline" className="px-4 py-1.5 h-auto text-[10px] uppercase tracking-[0.2em] font-medium border-white/10 bg-white/5 text-white mb-6">
                                        Pricing
                                    </Badge>
                                    <h2 className="text-4xl sm:text-6xl font-bold tracking-tight mb-6 text-white leading-tight">
                                        Simple, <Cover className="text-blue-500">transparent</Cover> plans.
                                    </h2>
                                    <p className="text-white/50 max-w-lg mx-auto font-light text-lg">
                                        Choose the plan that best fits your content creation needs.
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch relative">
                                    {/* Ambient background glow for the whole section */}
                                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-blue-500/5 blur-[120px] rounded-full pointer-events-none"></div>

                                    {/* Free Plan */}
                                    <div className="relative group h-full">
                                        <div className="h-full rounded-[2.5rem] p-1 border border-white/10 bg-white/[0.02] backdrop-blur-xl overflow-hidden hover:bg-white/[0.04] transition-all duration-700">
                                            <div className="p-10 sm:p-12 h-full flex flex-col">
                                                <div className="mb-10">
                                                    <div className="text-[10px] uppercase tracking-[0.2em] font-bold text-white/40 mb-4">Starter</div>
                                                    <div className="flex items-baseline gap-2 mb-2">
                                                        <span className="text-5xl font-bold text-white tracking-tight">Rs 0</span>
                                                        <span className="text-white/40 text-sm font-light">/month</span>
                                                    </div>
                                                    <p className="text-white/60 text-sm font-light">Perfect for testing the waters.</p>
                                                </div>

                                                <ul className="space-y-5 mb-12 flex-1">
                                                    {[
                                                        { text: '5 posts per day', active: true },
                                                        { text: 'Idea to post generation', active: true },
                                                        { text: 'Basic AI quality', active: true },
                                                        { text: 'Community Support', active: true },
                                                        { text: 'YouTube features', active: false }
                                                    ].map((feat, i) => (
                                                        <li key={i} className="flex items-center gap-4 text-sm">
                                                            <div className={`w-5 h-5 rounded-full flex items-center justify-center ${feat.active ? 'bg-blue-500/10 text-blue-500' : 'bg-white/5 text-white/20'}`}>
                                                                <iconify-icon icon={feat.active ? "solar:check-circle-bold" : "solar:close-circle-bold"} width="14"></iconify-icon>
                                                            </div>
                                                            <span className={feat.active ? "text-white/80" : "text-white/20 line-through"}>{feat.text}</span>
                                                        </li>
                                                    ))}
                                                </ul>

                                                <Link to="/signup" className="group/btn relative w-full py-5 rounded-2xl bg-white/5 border border-white/10 text-white font-medium text-sm overflow-hidden text-center transition-all">
                                                    <span className="relative z-10">Get Started Free</span>
                                                    <div className="absolute inset-0 bg-white/5 translate-y-full group-hover/btn:translate-y-0 transition-transform duration-500" />
                                                </Link>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Pro Plan */}
                                    <div className="relative group h-full">
                                        {/* Premium Badge */}
                                        <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 bg-blue-500 text-white text-[10px] font-bold uppercase tracking-[0.2em] rounded-full shadow-[0_0_20px_rgba(59,130,246,0.5)]">
                                            Most Popular
                                        </div>

                                        <div className="h-full rounded-[2.5rem] p-1 border border-blue-500/30 bg-blue-500/[0.03] backdrop-blur-3xl overflow-hidden relative group/pro">
                                            {/* Glossy overlay */}
                                            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/[0.05] to-transparent pointer-events-none" />

                                            <div className="p-10 sm:p-12 h-full flex flex-col relative z-10">
                                                <div className="mb-10">
                                                    <div className="text-[10px] uppercase tracking-[0.2em] font-bold text-blue-400 mb-4">Professional</div>
                                                    <div className="flex items-baseline gap-2 mb-2">
                                                        <span className="text-5xl font-bold text-white tracking-tight">Rs 1499</span>
                                                        <span className="text-blue-400/60 text-sm font-light">/month</span>
                                                    </div>
                                                    <p className="text-white/60 text-sm font-light">For serious creators scaling up.</p>
                                                </div>

                                                <ul className="space-y-5 mb-12 flex-1">
                                                    {[
                                                        { text: '50 high-quality posts/day', active: true },
                                                        { text: 'YouTube video extraction', active: true },
                                                        { text: 'All social platforms supported', active: true },
                                                        { text: 'Advanced AI personalization', active: true },
                                                        { text: 'Priority server access', active: true },
                                                        { text: 'Premium support 24/7', active: true }
                                                    ].map((feat, i) => (
                                                        <li key={i} className="flex items-center gap-4 text-sm">
                                                            <div className="w-5 h-5 rounded-full bg-blue-500/20 text-blue-500 flex items-center justify-center">
                                                                <iconify-icon icon="solar:check-circle-bold" width="14"></iconify-icon>
                                                            </div>
                                                            <span className="text-white font-normal">{feat.text}</span>
                                                        </li>
                                                    ))}
                                                </ul>

                                                <Link to="/signup" className="group/btn relative w-full py-5 rounded-2xl bg-blue-600 text-white font-bold text-sm overflow-hidden text-center shadow-xl shadow-blue-500/20 transition-all hover:scale-[1.02] active:scale-95">
                                                    <span className="relative z-10">Upgrade to Pro</span>
                                                    <div className="absolute inset-0 bg-gradient-to-r from-blue-400 to-blue-600 opacity-0 group-hover/btn:opacity-100 transition-opacity duration-500" />
                                                </Link>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <HatchPattern side="right" />
                    </section>

                    {/* ❓ FAQ SECTION */}
                    <section className="border-t border-white/10 flex justify-center items-stretch w-full bg-[#000000]" style={{ backgroundColor: '#000000' }}>
                        <HatchPattern side="left" />
                        <div className="flex-1 py-32 px-6 sm:px-12 relative z-10 bg-[#000000]" style={{ backgroundColor: '#000000' }}>
                            <div className="max-w-4xl mx-auto">
                                <div className="text-center mb-16">
                                    <Badge variant="outline" className="px-4 py-1.5 h-auto text-[10px] uppercase tracking-[0.2em] font-medium border-white/10 bg-white/5 text-white mb-6">
                                        FAQ
                                    </Badge>
                                    <h2 className="text-4xl sm:text-6xl font-bold tracking-tight text-white">Common <Cover className="text-blue-500">questions</Cover></h2>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    {[
                                        { q: 'Does Penvox work with YouTube links?', a: 'Yes. You can paste a YouTube link and Penvox turns the video into post content.' },
                                        { q: 'Which platforms are supported?', a: 'Penvox supports LinkedIn, X, and Reddit.' },
                                        { q: 'Do I need to pay to try it?', a: 'No. You can start for free.' },
                                        { q: 'Can I control the tone of the content?', a: 'Yes. You can choose the tone and adjust the length.' },
                                        { q: 'Does Penvox save my posts?', a: 'Yes. You can save posts and organize them in your content library.' },
                                        { q: 'Is this good for agencies and teams?', a: 'Yes. It works well for people who need to create content regularly and stay organized.' }
                                    ].map((faq, i) => (
                                        <div key={i} className="p-8 rounded-3xl bg-white/[0.02] border border-white/5 hover:border-white/10 transition-colors">
                                            <h4 className="text-lg font-medium text-white mb-3">{faq.q}</h4>
                                            <p className="text-white/50 font-light leading-relaxed">{faq.a}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                        <HatchPattern side="right" />
                    </section>

                    {/* 🎯 FINAL CTA */}
                    <section className="border-t border-white/10 flex justify-center items-stretch w-full scroll-reveal bg-[#000000]" style={{ backgroundColor: '#000000' }}>
                        <HatchPattern side="left" />
                        <div className="flex-1 py-48 px-6 text-center relative z-10 bg-[#000000] overflow-hidden" style={{ backgroundColor: '#000000' }}>
                            {/* Animated Background Elements */}
                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-blue-500/10 blur-[140px] rounded-full pointer-events-none animate-pulse"></div>

                            <div className="relative z-10 max-w-4xl mx-auto">
                                <Badge variant="outline" className="px-4 py-1.5 h-auto text-[10px] uppercase tracking-[0.3em] font-bold border-white/10 bg-white/5 text-white mb-10">
                                    Ready to scale?
                                </Badge>

                                <h2 className="text-6xl sm:text-7xl lg:text-9xl font-bold tracking-[-0.04em] mb-10 text-white leading-[0.9]">
                                    Stop thinking.<br />
                                    <Cover className="text-blue-500">Start posting.</Cover>
                                </h2>

                                <p className="text-xl sm:text-2xl text-white/50 font-light mb-16 max-w-2xl mx-auto leading-relaxed">
                                    Join creators who turn ideas into content with Penvox.
                                </p>

                                <div className="flex flex-col items-center gap-8">
                                    {isAuthenticated ? (
                                        <CollaborateButton text="Create your first post" to="/app/generate" className="shadow-2xl shadow-blue-500/20" />
                                    ) : (
                                        <CollaborateButton text="Get Started for Free" to="/signup" className="shadow-2xl shadow-blue-500/20" />
                                    )}

                                    <div className="flex items-center gap-6 text-white/30 text-[10px] uppercase tracking-[0.2em] font-medium">
                                        <span className="flex items-center gap-2"><iconify-icon icon="solar:shield-check-bold" className="text-blue-500/50"></iconify-icon> No credit card required</span>
                                        <span className="w-1 h-1 rounded-full bg-white/10"></span>
                                        <span className="flex items-center gap-2"><iconify-icon icon="solar:bolt-bold" className="text-blue-500/50"></iconify-icon> Instant setup</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <HatchPattern side="right" />
                    </section>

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
                                    <a href="#pricing" className="text-white/90 hover:text-white transition-colors">Pricing</a>
                                    <a href="#how-it-works" className="text-white/90 hover:text-white transition-colors">How it works</a>
                                    {isAuthenticated ? (
                                        <Link to="/app/generate" className="text-[#3B82F6] hover:text-[#3B82F6]/80 transition-colors">Go to App</Link>
                                    ) : (
                                        <Link to="/login" className="text-white/90 hover:text-white transition-colors">Login</Link>
                                    )}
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
