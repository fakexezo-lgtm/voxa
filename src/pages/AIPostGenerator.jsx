import React, { useState, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../utils/supabase';
import PaymentModal from '../components/PaymentModal';

gsap.registerPlugin(ScrollTrigger);

// Helper to normalize YouTube URLs (handles shorts, youtu.be, etc)
const getYouTubeID = (url) => {
    if (!url) return null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=|shorts\/)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2] && match[2].length === 11) ? match[2] : null;
};

export default function AIPostGenerator() {
    const { user, logout, profile, setProfile, refetchProfile } = useAuth();
    const navigate = useNavigate();

    // Bulletproof Admin Check
    const isAdmin = profile?.is_admin === true;
    // Treat null profile (loading) as free — NEVER unlock features before profile loads
    const isFree = !isAdmin && (!profile || profile.role === 'free');
    const isPro = !isAdmin && profile?.role === 'pro';

    const [lastRequestTime, setLastRequestTime] = useState(0);
    const [cooldownRemaining, setCooldownRemaining] = useState(0);
    const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [upgradeFeature, setUpgradeFeature] = useState('');

    const [activeTab, setActiveTab] = useState('idea');
    const [emojiOn, setEmojiOn] = useState(true);
    const [isGenerating, setIsGenerating] = useState(false);
    const [showResult, setShowResult] = useState(false);
    const [tone, setTone] = useState('Professional');
    const [isToneOpen, setIsToneOpen] = useState(false);
    const [charCount, setCharCount] = useState(250);
    const [previewTab, setPreviewTab] = useState('linkedin');
    const [isRegenerating, setIsRegenerating] = useState(false);
    const [generationStep, setGenerationStep] = useState('');
    const [generationProgress, setGenerationProgress] = useState(0);
    const abortControllerRef = useRef(null);
    const [isSaved, setIsSaved] = useState(false);
    const [isCopied, setIsCopied] = useState(false);
    const [previewImage, setPreviewImage] = useState("/post preview.png");

    const [isLibraryOpen, setIsLibraryOpen] = useState(false);
    const [isLoadingLibrary, setIsLoadingLibrary] = useState(false);
    const [savedPosts, setSavedPosts] = useState([]);
    const [copiedPostId, setCopiedPostId] = useState(null);

    const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
    const [selectedImageFile, setSelectedImageFile] = useState(null);
    const [deleteConfirmPostId, setDeleteConfirmPostId] = useState(null);
    const [deletedPostBackup, setDeletedPostBackup] = useState(null);
    const [showUndoToast, setShowUndoToast] = useState(false);
    const [postSource, setPostSource] = useState(null); // 'ai' | 'template'
    const [latestPayment, setLatestPayment] = useState(null);
    const [showPaymentAlert, setShowPaymentAlert] = useState(false);

    const fileInputRef = useRef(null);

    const resultText = {
        linkedin: "Stuck on a complex problem? Let's break it down into simple steps.\n\n1. Define the core issue without jargon.\n2. Identify the smallest solvable piece.\n3. Fix it.\n4. Repeat.\n\nClarity comes from action, not endless planning. Stop overthinking and start building. 🚀 #leadership #productivity #startups",
        twitter: "Stuck on a complex problem? \n\n1. Define the core issue without jargon.\n2. Identify the smallest solvable piece.\n3. Fix it.\n4. Repeat.\n\nClarity comes from action, not endless planning. 🚀",
        reddit: "How I handle complex problems (and why overthinking is killing your progress)\n\nI used to get stuck on complex problems all the time. Here's what I do now:\n\n1. Define the core issue without jargon.\n2. Identify the smallest solvable piece.\n3. Fix it.\n4. Repeat.\n\nClarity comes from action. Stop overthinking and just start building. Has anyone else struggled with this?"
    };

    const bgContainerRef = useRef(null);
    const headerRef = useRef(null);

    const [generatedPost, setGeneratedPost] = useState('');
    const [transcript, setTranscript] = useState('');
    const [isTranscriptExpanded, setIsTranscriptExpanded] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [inputText, setInputText] = useState('');


    // Keep the animated background logic
    useEffect(() => {
        // --- Background V-Shape Animation ---
        const bgContainer = bgContainerRef.current;
        if (!bgContainer) return;

        bgContainer.innerHTML = '';

        const numBars = window.innerWidth < 640 ? 15 : 31;
        const bars = [];

        for (let i = 0; i < numBars; i++) {
            const bar = document.createElement('div');
            const dist = Math.abs(i - Math.floor(numBars / 2)) / Math.floor(numBars / 2);
            const baseHeight = 15 + (dist * 60);

            bar.className = 'flex-1 origin-bottom rounded-t-full transition-transform duration-75';
            bar.style.background = 'linear-gradient(to top, #020617 0%, #1e3a8a 22%, #ffffff 42%, #3b82f6 65%, transparent 95%)';
            bar.style.height = `${baseHeight}vh`;

            bgContainer.appendChild(bar);
            bars.push({ el: bar, baseHeight: baseHeight, offset: i * 0.15 });
        }

        let animationFrameId;
        let time = 0;

        function animateBg() {
            time += 0.015;
            bars.forEach(b => {
                const wave = Math.sin(time + b.offset) * 8;
                const scale = (b.baseHeight + wave) / b.baseHeight;
                b.el.style.transform = `scaleY(${scale})`;
            });
            animationFrameId = requestAnimationFrame(animateBg);
        }

        animateBg();

        // --- GSAP ScrollTrigger Masked Reveal ---
        const tl = gsap.timeline({
            scrollTrigger: {
                trigger: headerRef.current,
                start: 'top 80%',
            }
        });

        tl.to('.reveal-text', {
            y: 0,
            duration: 0.8,
            stagger: 0.1,
            ease: 'power4.out'
        })
            .to('#hero-subtitle', {
                opacity: 1,
                y: -5,
                duration: 0.8,
                ease: 'power2.out'
            }, "-=0.4");

        return () => {
            cancelAnimationFrame(animationFrameId);
            tl.kill();
            ScrollTrigger.getAll().forEach(t => t.kill());
        };
    }, []);

    // Cooldown timer
    useEffect(() => {
        if (cooldownRemaining > 0 && profile?.role !== 'admin') {
            const timer = setTimeout(() => setCooldownRemaining(cooldownRemaining - 1), 1000);
            return () => clearTimeout(timer);
        }
    }, [cooldownRemaining, profile]);

    // Progress Bar Animation
    useEffect(() => {
        let interval;
        if (isGenerating) {
            setGenerationProgress(0);
            interval = setInterval(() => {
                setGenerationProgress(prev => {
                    if (prev >= 95) return prev; // Hold near end until data arrives
                    const increment = prev < 60 ? 5 : 1;
                    return prev + increment;
                });
            }, 500);
        }
        return () => clearInterval(interval);
    }, [isGenerating]);

    // Task 5, 7, 8: Robust Fetch logic for Library
    useEffect(() => {
        // Task 8: Log user.id
        const logId = user?.id || 'NO_USER';
        console.log(`[Penvox Debug] Auth State: ${logId}`);

        if (!user?.id) {
            setSavedPosts([]);
            return;
        }

        // Task 8: Log fetch
        console.log(`[Penvox Debug] Library Fetching for: ${user.id}`);

        const fetchSavedPosts = async () => {
            setIsLoadingLibrary(true);
            try {
                const { data, error } = await supabase
                    .from('posts')
                    .select('*')
                    .eq('user_id', user.id)
                    .order('created_at', { ascending: false });

                if (error) {
                    if (error.status === 406 || error.code === 'PGRST116') {
                        console.warn("[Penvox Debug] Posts fetch skipped or not found (406/404)");
                        setSavedPosts([]);
                    } else {
                        console.error('[Penvox Debug] Fetch Error:', error);
                    }
                } else if (data) {
                    console.log(`[Penvox Debug] Fetch Success: ${data?.length || 0} posts found`);
                    setSavedPosts(() => data || []);
                }
            } catch (error) {
                console.error('[Penvox Debug] Library Fetch Error:', error);
            } finally {
                setIsLoadingLibrary(false);
            }
        };

        // Add a small delay on reload to ensure AuthContext has session
        const fetchTimeout = setTimeout(() => {
            if (user?.id) fetchSavedPosts();
        }, 400);

        // Task 7: Realtime listener for cross-device/tab sync
        const channel = supabase
            .channel(`public-posts-${user.id}`)
            .on('postgres_changes', {
                event: '*',
                schema: 'public',
                table: 'posts',
                filter: `user_id=eq.${user.id}`
            }, (payload) => {
                console.log("[Penvox Debug] Realtime Change:", payload.eventType);
                fetchSavedPosts();
            })
            .subscribe();

        return () => {
            clearTimeout(fetchTimeout);
            supabase.removeChannel(channel);
        };
    }, [user?.id]);

    // Fetch latest payment status
    useEffect(() => {
        if (!user?.id) return;

        const fetchPaymentStatus = async () => {
            try {
                const { data, error } = await supabase
                    .from('payments')
                    .select('*')
                    .eq('user_id', user.id)
                    .order('created_at', { ascending: false })
                    .limit(1);

                if (error) {
                    if (error.status === 406) {
                        console.warn("[Penvox Debug] Payments fetch 406 - Check Supabase Schema Cache");
                    } else {
                        console.error('[Penvox Debug] Payment Status Error:', error);
                    }
                    return;
                }
                
                if (data && data.length > 0) {
                    const latest = data[0];
                    setLatestPayment(latest);
                    
                    // Check if we've already shown/dismissed this specific payment alert
                    const dismissedAlertId = localStorage.getItem('penvox_dismissed_payment');
                    
                    if (latest.id !== dismissedAlertId) {
                        if (latest.status === 'pending' || latest.status === 'rejected' ||
                            (latest.status === 'approved' && new Date(latest.created_at) > new Date(Date.now() - 24 * 60 * 60 * 1000))) {
                            setShowPaymentAlert(true);
                        }
                    }
                }
            } catch (err) {
                console.warn("[Penvox] Could not fetch payment status (likely RLS):", err.message);
            }
        };

        fetchPaymentStatus();

        // Subscribe to payment changes
        const channel = supabase
            .channel(`payment-status-${user.id}`)
            .on('postgres_changes', {
                event: 'UPDATE',
                schema: 'public',
                table: 'payments',
                filter: `user_id=eq.${user.id}`
            }, (payload) => {
                setLatestPayment(payload.new);
                setShowPaymentAlert(true);
                if (payload.new.status === 'approved') {
                    refetchProfile();
                }
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [user?.id]);

    const openUpgradeModal = (feature) => {
        setUpgradeFeature(feature);
        setIsUpgradeModalOpen(true);
    };

    const handleGenerate = async () => {
        setErrorMsg('');
        if (!user) { setErrorMsg('Please log in to generate posts.'); return; }
        if (!inputText.trim()) { setErrorMsg('Please enter an idea or a video URL.'); return; }

        // Task 3: Fix youtube - use getYouTubeID and send videoId not URL
        let youtubeId = null;
        if (activeTab === 'youtube') {
            youtubeId = getYouTubeID(inputText);
            if (!youtubeId) {
                setErrorMsg('Invalid YouTube URL. Please provide a standard video link.');
                return;
            }
            console.log("[Penvox Debug] YouTube ID Extracted:", youtubeId);
        }

        // Cooldown (UX only, backend enforces)
        if (!isAdmin) {
            const now = Date.now();
            const timeSinceLast = (now - lastRequestTime) / 1000;
            if (timeSinceLast < 20) {
                setCooldownRemaining(Math.ceil(20 - timeSinceLast));
                return;
            }
        }

        setIsGenerating(true);
        setShowResult(false);
        setPreviewImage("/post preview.png");
        setGenerationStep(activeTab === 'youtube' ? 'Analyzing YouTube video...' : 'Writing your post...');
        setGenerationProgress(5);

        // Create ONE abort controller for the entire generation attempt
        const controller = new AbortController();
        abortControllerRef.current = controller;

        // Hard 15-second timeout so it NEVER hangs forever in production
        const timeoutId = setTimeout(() => {
            if (!controller.signal.aborted) {
                console.warn("[Penvox] Generation timed out, aborting...");
                controller.abort();
            }
        }, 15000);

        const callApi = async (payload, token) => {
            const functionUrl = `/api/generate`;
            const maxRetries = 1;
            for (let i = 0; i <= maxRetries; i++) {
                try {
                    const response = await fetch(functionUrl, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                        body: JSON.stringify(payload),
                        signal: controller.signal
                    });

                    const resData = await response.json().catch(() => ({ error: 'Unknown server error' }));

                    if (!response.ok) {
                        if (response.status >= 500 && i < maxRetries) {
                            console.warn(`Server error (attempt ${i + 1}), retrying...`);
                            await new Promise(r => setTimeout(r, 1500));
                            continue;
                        }
                        throw new Error(resData.error || `Error ${response.status}`);
                    }
                    return resData;
                } catch (err) {
                    if (err.name === 'AbortError') throw new Error("Request cancelled or timed out. Please try again.");
                    if (i === maxRetries) throw err;
                    await new Promise(r => setTimeout(r, 1500));
                }
            }
        };

        try {
            setLastRequestTime(Date.now());
            const { data: sessionData } = await supabase.auth.getSession();

            if (!sessionData?.session?.access_token) {
                throw new Error("Session expired. Please reload the page and try again.");
            }

            const payload = {
                tone, chars: charCount, emoji: emojiOn,
                ...(activeTab === 'youtube' ? { url: inputText } : { idea: inputText })
            };

            console.log("[Penvox] Starting generation...", { mode: activeTab, tone, chars: charCount });
            const data = await callApi(payload, sessionData.session.access_token);
            console.log("[Penvox] API Response received:", data ? "Success" : "Empty");

            if (data) {
                if (activeTab === 'youtube' && (!data.transcript || data.transcript.length < 50)) {
                    console.warn("[Penvox] Transcript unavailable, proceeding with basic generation.");
                }

                setGenerationStep('Finalizing content...');
                setGenerationProgress(100);
                refetchProfile().catch(() => { });
                
                // Process response directly — do NOT use setTimeout (it escapes the try/catch)
                try {
                    processResponse(data);
                } catch (processErr) {
                    console.error("[Penvox] processResponse crashed:", processErr);
                    setErrorMsg("Post was generated but failed to display. Please try again.");
                }
            }
        } catch (err) {
            if (err.message === "CAPTIONS_UNAVAILABLE" || err.message.toLowerCase().includes("transcript") || err.message.toLowerCase().includes("captions")) {
                setErrorMsg("Captions are currently unavailable for this video. You can still generate a post! Switch to 'Write Idea' mode and describe what the video is about in a sentence or two.");
            } else if (err.message.includes("DAILY_POST_LIMIT")) {
                setErrorMsg(`You reached your daily limit of ${profile?.role === 'pro' ? '50' : '5'} posts. Please wait until tomorrow.`);
            } else if (err.message.includes("PRO_FEATURE")) {
                setErrorMsg("YouTube is a Pro feature. Please upgrade to use this!");
                openUpgradeModal('YouTube to Post');
            } else if (err.message.includes("DAILY_YT_LIMIT")) {
                setErrorMsg("YouTube daily limit reached (2/day). Please wait until tomorrow.");
            } else if (err.message.includes("MONTHLY_YT_LIMIT")) {
                setErrorMsg("YouTube monthly limit reached (10/month). Please wait until next month.");
            } else if (err.message.includes("GLOBAL_LIMIT")) {
                setErrorMsg("YouTube temporarily unavailable due to high system load. Please try again later or use 'Write Idea' mode.");
            } else if (err.message.includes("wait 20 seconds") || err.message.includes("429")) {
                setErrorMsg("You're going too fast! Please wait a few seconds before generating again.");
            } else {
                setErrorMsg(err.message || 'Generation failed. Please try again.');
            }
            console.error("[Penvox Debug] Generation Error:", err);
        } finally {
            clearTimeout(timeoutId);
            setIsGenerating(false);
            setGenerationStep('');
            setGenerationProgress(0);
        }
    };

    const handleCancelGeneration = () => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
            setIsGenerating(false);
            setGenerationStep('');
        }
    };

    const processResponse = (data) => {
        console.log("Penvox: Processing API data...", data);

        // Track generation source (ai vs template)
        setPostSource(data.source || 'ai');

        if (data.transcript) {
            let cleanTranscript = data.transcript;
            setTranscript(cleanTranscript);
            setIsTranscriptExpanded(true);
        } else {
            setTranscript('');
        }

        // Ensure post content is always a standardized object
        const rawPost = data.post || data.generated_post || data;
        let finalPost = { linkedin: "", twitter: "", reddit: "" };

        if (typeof rawPost === 'string') {
            finalPost = { linkedin: rawPost, twitter: rawPost, reddit: rawPost };
        } else if (typeof rawPost === 'object' && rawPost !== null) {
            finalPost = {
                linkedin: rawPost.linkedin || rawPost.content || JSON.stringify(rawPost),
                twitter: rawPost.twitter || rawPost.content || JSON.stringify(rawPost),
                reddit: rawPost.reddit || rawPost.content || JSON.stringify(rawPost)
            };
        }

        setGeneratedPost(finalPost);
        setShowResult(true);
    };

    const handleRegenerate = async () => {
        setIsRegenerating(true);
        await handleGenerate();
        setIsRegenerating(false);
    };

    const handleSave = async () => {
        if (profile?.role === 'free' && !isAdmin) {
            openUpgradeModal('saving posts to library');
            return;
        }
        setIsSaved(true);

        const currentPostContent = typeof generatedPost === 'string'
            ? generatedPost
            : (generatedPost[previewTab] || generatedPost.linkedin || JSON.stringify(generatedPost));

        let finalImageUrl = null;

        // If there's a file to upload
        if (selectedImageFile) {
            const filePath = `${user.id}/${Date.now()}-${selectedImageFile.name}`;

            const { data: uploadData, error: uploadError } = await supabase.storage
                .from('post-images')
                .upload(filePath, selectedImageFile);

            if (!uploadError && uploadData) {
                const { data: urlData } = supabase.storage
                    .from('post-images')
                    .getPublicUrl(filePath);
                finalImageUrl = urlData.publicUrl;
            } else {
                console.error("Storage upload error:", uploadError);
                setErrorMsg(`Image upload failed: ${uploadError.message}. Saving post without image.`);
                setTimeout(() => setErrorMsg(''), 5000);
            }
        } else if (previewImage && !previewImage.startsWith('blob:')) {
            // If no new file but we have a non-blob preview image (like an AI generated one or default)
            finalImageUrl = previewImage;
        }

        const newPost = {
            user_id: user?.id,
            platform: previewTab,
            content: currentPostContent,
            image_url: finalImageUrl,
            chars: currentPostContent.length
        };

        const { data, error } = await supabase.from('posts').insert([newPost]).select('*').single();

        if (error) {
            console.error("Failed to save post:", error);
            alert(`Supabase Error: ${error.message} \nDetails: ${error.details || ''}`);
        } else if (data) {
            setSavedPosts(prev => [data, ...prev]);
        } else {
            setSavedPosts(prev => [{ ...newPost, id: Date.now() }, ...prev]);
        }

        setTimeout(() => setIsSaved(false), 2000);
    };

    const handleCopy = () => {
        setIsCopied(true);

        const currentPostContent = typeof generatedPost === 'string'
            ? generatedPost
            : (generatedPost[previewTab] || generatedPost.linkedin || JSON.stringify(generatedPost));

        navigator.clipboard.writeText(currentPostContent);
        setTimeout(() => setIsCopied(false), 2000);
    };

    const handleCopyPost = (id, content) => {
        navigator.clipboard.writeText(content);
        setCopiedPostId(id);
        setTimeout(() => setCopiedPostId(null), 2000);
    };

    const handleOpenLibrary = () => {
        setIsLibraryOpen(true);
        setIsLoadingLibrary(true);
        setTimeout(() => setIsLoadingLibrary(false), 800);
    };

    const handleImageUpload = (e) => {
        const file = e.target.files[0];
        if (file) {
            setSelectedImageFile(file);
            const url = URL.createObjectURL(file);
            setPreviewImage(url);
        }
    };

    const handleRemoveImage = () => {
        setPreviewImage(null);
        setSelectedImageFile(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };

    const handleLogout = () => {
        setIsLogoutModalOpen(false);
        // Fire and forget logout to avoid hanging UI
        logout();
        navigate('/');
    };

    const confirmDeletePost = async (postId) => {
        const postToDelete = savedPosts.find(p => p.id === postId);
        if (!postToDelete) return;


        // Task 4: Use functional update
        setSavedPosts(prev => prev.filter(p => p.id !== postId));
        setDeleteConfirmPostId(null);
        setDeletedPostBackup(postToDelete);
        setShowUndoToast(true);

        const { error } = await supabase.from('posts').delete().eq('id', postId);
        if (error) console.error("Error deleting post:", error);

        // Permanently delete image from storage after undo period expires
        setTimeout(async () => {
            setShowUndoToast(false);

            // If the user didn't undo, and there was an image, delete it
            if (postToDelete.image_url && !deletedPostBackup) {
                // Extract path from Supabase URL: .../public/post-images/[path]
                const urlParts = postToDelete.image_url.split('/post-images/');
                if (urlParts.length > 1) {
                    const storagePath = urlParts[1];
                    console.log(`[Penvox Debug] Cleaning up orphaned image: ${storagePath}`);
                    await supabase.storage.from('post-images').remove([storagePath]);
                }
            }

            setDeletedPostBackup(null);
        }, 5000);
    };

    const handleUndoDelete = async () => {
        if (!deletedPostBackup) return;

        setShowUndoToast(false);

        // Remove id before inserting to let DB generate a new one, or keep it if UUID
        const { id, ...postData } = deletedPostBackup;

        const { data, error } = await supabase.from('posts').insert([postData]).select('*').single();

        if (!error && data) {
            // Task 4: Use functional update
            setSavedPosts(prev => [data, ...prev]);
        }
        setDeletedPostBackup(null);
    };

    return (
        <section className="bg-[#030303] text-[#888888] font-sans antialiased selection:bg-[#3B82F6]/30 overflow-x-hidden min-h-screen">
            <div ref={bgContainerRef} className="fixed inset-0 z-0 flex items-end justify-center gap-[2px] sm:gap-1 opacity-40 pointer-events-none"></div>

            <div className="fixed inset-0 pointer-events-none z-0 flex justify-center items-center">
                <div className="w-full max-w-2xl aspect-square bg-[#3B82F6]/20 blur-[120px] rounded-full mix-blend-screen transform -translate-y-1/4"></div>
            </div>

            <div className="fixed inset-0 pointer-events-none z-0 flex justify-center">
                <div className="w-full max-w-5xl border-x border-white/5 relative h-full">
                    <div className="absolute top-0 -left-[2.5px] w-[4px] h-[4px] bg-white/20"></div>
                    <div className="absolute top-0 -right-[2.5px] w-[4px] h-[4px] bg-white/20"></div>
                    <div className="absolute bottom-0 -left-[2.5px] w-[4px] h-[4px] bg-white/20"></div>
                    <div className="absolute bottom-0 -right-[2.5px] w-[4px] h-[4px] bg-white/20"></div>
                    <div className="absolute top-1/2 -left-[2.5px] w-[4px] h-[4px] bg-white/10"></div>
                    <div className="absolute top-1/2 -right-[2.5px] w-[4px] h-[4px] bg-white/10"></div>
                </div>
            </div>

            <div className="absolute top-4 right-4 sm:top-8 sm:right-8 z-40 flex items-center gap-2 sm:gap-3">
                {user && (
                    <div className="hidden sm:flex items-center gap-2 pr-3 border-r border-white/10">
                        {user.user_metadata?.avatar_url ? (
                            <img
                                src={user.user_metadata.avatar_url}
                                alt="User Avatar"
                                className="w-7 h-7 rounded-full object-cover border border-white/10"
                                referrerPolicy="no-referrer"
                            />
                        ) : (
                            <div className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center text-xs text-white font-medium border border-white/10">
                                {(user?.user_metadata?.full_name?.[0] || user?.email?.[0] || "U").toUpperCase()}
                            </div>
                        )}
                        <span className="text-xs font-medium text-white">{user?.user_metadata?.full_name || user?.email?.split('@')[0] || "User"}</span>
                        <button onClick={() => setIsLogoutModalOpen(true)} className="ml-2 text-xs text-[#888888] hover:text-white transition-colors" title="Logout">
                            <iconify-icon icon="solar:logout-2-linear" width="16"></iconify-icon>
                        </button>
                    </div>
                )}
                {/* Mobile Logout */}
                {user && (
                    <button onClick={() => setIsLogoutModalOpen(true)} className="sm:hidden flex items-center justify-center w-8 h-8 bg-[#18181b] border border-white/10 hover:border-white/20 rounded-lg text-sm text-[#888888] hover:text-white transition-colors">
                        <iconify-icon icon="solar:logout-2-linear" width="16"></iconify-icon>
                    </button>
                )}
                {isAdmin && (
                    <button onClick={() => navigate('/admin')} className="flex items-center gap-2 px-2.5 sm:px-4 py-1.5 sm:h-9 bg-blue-600/20 border border-blue-500/30 hover:bg-blue-600/30 hover:border-blue-500/50 rounded-lg sm:rounded-xl text-xs sm:text-sm text-blue-400 transition-all shadow-lg">
                        <iconify-icon icon="solar:shield-keyhole-linear" width="14" className="sm:w-[16px]"></iconify-icon>
                        <span className="font-medium hidden xs:inline sm:inline">Admin</span>
                    </button>
                )}
                <button onClick={handleOpenLibrary} className="flex items-center gap-2 px-2.5 sm:px-4 py-1.5 sm:h-9 bg-[#18181b] border border-white/10 hover:border-white/20 rounded-lg sm:rounded-xl text-xs sm:text-sm text-white transition-all hover:bg-white/5 group shadow-lg">
                    <iconify-icon icon="solar:folder-with-files-linear" width="14" className="text-[#888888] group-hover:text-white transition-colors sm:w-[16px]"></iconify-icon>
                    <span className="font-medium hidden xs:inline sm:inline">Library</span>
                    {isLoadingLibrary && savedPosts.length === 0 ? (
                        <div className="flex items-center justify-center min-w-4 h-4 sm:min-w-5 sm:h-5 px-1 ml-1 bg-white/5 rounded-full animate-pulse">
                            <iconify-icon icon="solar:spinner-linear" width="10" className="animate-spin text-[#888888]"></iconify-icon>
                        </div>
                    ) : (
                        <span className="flex items-center justify-center min-w-4 h-4 sm:min-w-5 sm:h-5 px-1 bg-white/10 text-white text-[9px] sm:text-[10px] font-medium rounded-full ml-1">{savedPosts.length}</span>
                    )}
                </button>
            </div>

            <main className="relative z-20 flex justify-center min-h-screen px-4 pb-24 sm:pb-12 pt-20 sm:pt-24">
                <div className="w-full max-w-[640px] flex flex-col items-center">

                    <div ref={headerRef} className="flex flex-col items-center mb-10 w-full">
                        {errorMsg && (
                            <div className="w-full mb-6 bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-3 rounded-xl text-center">
                                {errorMsg}
                            </div>
                        )}

                        {showPaymentAlert && latestPayment && (
                            <div className={`w-full mb-6 p-4 rounded-2xl border flex items-center justify-between gap-4 animate-in slide-in-from-top-4 duration-500 ${latestPayment.status === 'pending' ? 'bg-yellow-500/10 border-yellow-500/20 text-yellow-500' :
                                latestPayment.status === 'approved' ? 'bg-green-500/10 border-green-500/20 text-green-500' :
                                    'bg-red-500/10 border-red-500/20 text-red-400'
                                }`}>
                                <div className="flex items-center gap-3">
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${latestPayment.status === 'pending' ? 'bg-yellow-500/20' :
                                        latestPayment.status === 'approved' ? 'bg-green-500/20' :
                                            'bg-red-500/20'
                                        }`}>
                                        <iconify-icon icon={
                                            latestPayment.status === 'pending' ? "solar:clock-circle-bold" :
                                                latestPayment.status === 'approved' ? "solar:check-circle-bold" :
                                                    "solar:danger-circle-bold"
                                        } width="18"></iconify-icon>
                                    </div>
                                    <div>
                                        <p className="text-xs font-bold uppercase tracking-widest">
                                            {latestPayment.status === 'pending' ? 'Payment Under Review' :
                                                latestPayment.status === 'approved' ? 'Upgrade Successful' :
                                                    'Payment Rejected'}
                                        </p>
                                        <p className="text-[10px] opacity-70">
                                            {latestPayment.status === 'pending' ? 'Your Pro upgrade will be activated within 5 to 20 minutes maximum.' :
                                                latestPayment.status === 'approved' ? 'You are now a Pro member! Enjoy unlimited features.' :
                                                    'There was an issue with your payment. Please contact support.'}
                                        </p>
                                    </div>
                                </div>
                                <button 
                                    onClick={() => {
                                        setShowPaymentAlert(false);
                                        if (latestPayment?.id) {
                                            localStorage.setItem('penvox_dismissed_payment', latestPayment.id);
                                        }
                                    }} 
                                    className="text-current opacity-50 hover:opacity-100 transition-opacity"
                                >
                                    <iconify-icon icon="solar:close-circle-linear" width="18"></iconify-icon>
                                </button>
                            </div>
                        )}
                        <Link to="/" className="w-12 h-12 rounded-full overflow-hidden mb-6 flex-shrink-0 relative hover:opacity-80 transition-opacity">
                            <img src="/logo.png" alt="App Logo" className="w-full h-full object-cover opacity-100" />
                        </Link>

                        <h1 className="text-2xl sm:text-4xl font-medium tracking-tight text-white mb-3 text-center flex flex-wrap justify-center gap-x-2 leading-tight">
                            <div className="overflow-hidden inline-block"><span className="reveal-text inline-block transform translate-y-full">Generate</span></div>
                            <div className="overflow-hidden inline-block"><span className="reveal-text inline-block transform translate-y-full">better</span></div>
                            <div className="overflow-hidden inline-block"><span className="reveal-text inline-block transform translate-y-full">posts</span></div>
                            <div className="overflow-hidden inline-block"><span className="reveal-text inline-block transform translate-y-full">with</span></div>
                            <div className="overflow-hidden inline-block"><span className="reveal-text inline-block transform translate-y-full text-[#3B82F6]">AI</span></div>
                        </h1>
                        <p id="hero-subtitle" className="text-xs sm:text-sm text-[#888888] text-center max-w-[280px] sm:max-w-md opacity-0">Transform your scattered ideas into engaging social media content instantly.</p>

                        <div className="flex flex-col gap-1 mt-6 text-center">
                            <div className="flex items-center justify-center gap-3">
                                <div className={`px-4 py-1.5 rounded-full border text-[10px] uppercase tracking-[0.15em] font-bold shadow-lg ${isAdmin ? 'border-yellow-500/50 bg-yellow-500/20 text-yellow-500' : profile?.role === 'pro' ? 'border-[#3B82F6]/30 bg-[#3B82F6]/10 text-[#3B82F6]' : 'border-white/10 bg-white/5 text-[#888888]'}`}>
                                    {isAdmin ? '👑 Unlimited Access' : `${profile?.role || 'free'} Plan`}
                                </div>
                            </div>

                            {!isAdmin && profile && (
                                <div className="flex flex-col gap-1 mt-2">
                                    <div className="text-[10px] text-white/60 uppercase tracking-widest font-medium">
                                        {Math.max(0, (profile.role === 'pro' ? 50 : 5) - (profile.daily_count || 0))} posts left today
                                    </div>
                                    {profile.role === 'pro' ? (
                                        <div className="text-[9px] text-[#3B82F6] uppercase tracking-widest font-bold">
                                            YouTube: {Math.max(0, 2 - (profile.youtube_daily_count || 0))} left today ({Math.max(0, 10 - (profile.youtube_monthly_count || 0))} left this month)
                                        </div>
                                    ) : (
                                        <div className="text-[9px] text-gray-600 uppercase tracking-widest font-medium">
                                            YouTube available in Pro plan
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="flex p-1 bg-[#18181b]/50 backdrop-blur-md rounded-full border border-white/5 mb-8 relative w-full sm:w-auto">
                        <div className={`absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] bg-white/10 rounded-full transition-transform duration-300 ease-out ${activeTab === 'youtube' ? 'translate-x-[calc(100%+2px)]' : 'translate-x-0'}`}></div>
                        <button
                            className={`relative z-10 flex-1 sm:w-32 py-2 text-xs font-medium transition-colors ${activeTab === 'idea' ? 'text-white' : 'text-[#888888] hover:text-white'}`}
                            onClick={() => {
                                setActiveTab('idea');
                                setInputText('');
                                setErrorMsg('');
                            }}
                        >
                            Write Idea
                        </button>
                        <button
                            className={`relative z-10 flex-1 sm:w-32 py-2 text-xs font-medium transition-colors ${activeTab === 'youtube' ? 'text-white' : 'text-[#888888] hover:text-white'}`}
                            onClick={() => {
                                if (isFree) {
                                    openUpgradeModal('YouTube to Post');
                                } else {
                                    setActiveTab('youtube');
                                    setInputText('');
                                    setErrorMsg('');
                                }
                            }}
                        >
                            YouTube Link
                            {isFree && (
                                <iconify-icon icon="solar:lock-bold" className="absolute top-1 right-2 text-[10px] text-[#888888]/50"></iconify-icon>
                            )}
                        </button>
                    </div>

                    <div className="w-full relative rounded-3xl p-[1px] mb-6 group transition-all duration-300">
                        <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-white/10 via-white/5 to-transparent opacity-40 group-hover:opacity-80 transition-opacity duration-500 pointer-events-none"></div>

                        <div className="relative bg-[#18181b]/70 backdrop-blur-2xl rounded-[23px] w-full flex flex-col pt-4 overflow-visible">

                            {activeTab === 'idea' ? (
                                <div className="w-full px-4">
                                    <textarea
                                        className="w-full bg-transparent text-white placeholder-[#888888] text-sm sm:text-base resize-none outline-none min-h-[140px]"
                                        placeholder="Write your idea or thoughts..."
                                        value={inputText}
                                        onChange={(e) => setInputText(e.target.value)}
                                    ></textarea>
                                </div>
                            ) : (
                                <div className="w-full px-4 h-[140px] flex items-start pt-2">
                                    <div className="w-full relative flex items-center">
                                        <iconify-icon icon="solar:link-linear" className="absolute left-3 text-[#888888]" width="20"></iconify-icon>
                                        <input
                                            type="text"
                                            className="w-full bg-black/20 border border-white/5 rounded-xl py-3 pl-10 pr-4 text-sm text-white placeholder-[#888888] outline-none focus:border-white/20 transition-colors"
                                            placeholder="Paste YouTube link..."
                                            value={inputText}
                                            onChange={(e) => setInputText(e.target.value)}
                                        />
                                    </div>
                                </div>
                            )}

                            <div className="flex flex-wrap items-center justify-between px-3 sm:px-4 py-3 bg-black/20 border-t border-white/5 gap-y-3 sm:gap-2 overflow-visible custom-scrollbar rounded-b-[23px]">

                                <div className="relative flex items-center">
                                    <span className="text-[10px] text-[#888888] mr-1 sm:mr-2">Tone:</span>
                                    <button onClick={() => setIsToneOpen(!isToneOpen)} className="flex items-center gap-1.5 px-2 py-1.5 rounded-full hover:bg-white/5 transition-colors text-[11px] sm:text-xs text-[#888888] hover:text-white flex-shrink-0">
                                        <span>{tone}</span>
                                        <iconify-icon icon="solar:alt-arrow-down-linear" width="12"></iconify-icon>
                                    </button>
                                    {isToneOpen && (
                                        <div className="absolute bottom-full left-0 mb-2 w-32 sm:w-36 bg-[#18181b] border border-white/10 rounded-xl shadow-2xl z-[100] overflow-hidden">
                                            {[
                                                { name: 'Professional', free: true },
                                                { name: 'Casual', free: false },
                                                { name: 'Witty', free: false },
                                                { name: 'Inspirational', free: false },
                                                { name: 'Educational', free: false },
                                                { name: 'Controversial', free: false }
                                            ].map(t => (
                                                <button
                                                    key={t.name}
                                                    onClick={() => {
                                                        if (!t.free && isFree) {
                                                            openUpgradeModal('Advanced Tones');
                                                        } else {
                                                            setTone(t.name);
                                                            setIsToneOpen(false);
                                                        }
                                                    }}
                                                    className="w-full text-left px-3 py-2 text-xs text-[#888888] hover:text-white hover:bg-white/5 transition-colors flex items-center justify-between"
                                                >
                                                    {t.name}
                                                    {!t.free && isFree && (
                                                        <iconify-icon icon="solar:lock-bold" className="text-[10px] text-[#888888]/50"></iconify-icon>
                                                    )}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div className="hidden sm:block w-px h-4 bg-white/5 flex-shrink-0 mx-1"></div>

                                <div className="flex items-center gap-2 px-1 sm:px-2 flex-shrink-0 w-full sm:w-auto order-last sm:order-none pt-2 sm:pt-0 border-t border-white/5 sm:border-none mt-1 sm:mt-0">
                                    <span className="text-[10px] text-[#888888] whitespace-nowrap">Chars: {charCount}</span>
                                    <input
                                        type="range"
                                        min="50"
                                        max="500"
                                        step="10"
                                        value={charCount}
                                        onChange={(e) => setCharCount(Number(e.target.value))}
                                        className="flex-1 h-1 bg-white/10 rounded-full appearance-none outline-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:rounded-full cursor-pointer"
                                        style={{
                                            background: `linear-gradient(to right, #3B82F6 ${(charCount - 50) / 450 * 100}%, rgba(255,255,255,0.1) ${(charCount - 50) / 450 * 100}%)`
                                        }}
                                    />
                                </div>

                                <div className="hidden sm:block w-px h-4 bg-white/5 flex-shrink-0 mx-1"></div>

                                <button className="flex items-center gap-2 px-1 group flex-shrink-0 ml-auto sm:ml-0" onClick={() => setEmojiOn(!emojiOn)}>
                                    <span className="text-[10px] text-[#888888] group-hover:text-white transition-colors">Emoji</span>
                                    <iconify-icon icon="solar:emoji-funny-circle-linear" width="14" className="text-[#888888] group-hover:text-white transition-colors"></iconify-icon>
                                    <div className={`w-7 h-4 rounded-full relative transition-colors ${emojiOn ? 'bg-[#3B82F6]' : 'bg-white/10'}`}>
                                        <div className={`absolute top-0.5 w-3 h-3 rounded-full transition-transform ${emojiOn ? 'right-0.5 bg-white translate-x-0' : 'right-0.5 bg-[#888888] -translate-x-[12px]'}`}></div>
                                    </div>
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="w-full relative h-14 flex justify-center items-center mb-12">
                        <button
                            onClick={cooldownRemaining > 0 ? null : handleGenerate}
                            className={`absolute inset-0 w-full h-full bg-white text-black text-sm font-bold rounded-full flex items-center justify-center gap-2 hover:scale-[1.01] active:scale-[0.98] transition-all duration-300 z-10 ${isGenerating ? 'opacity-0 pointer-events-none scale-95' : 'opacity-100 pointer-events-auto scale-100'} disabled:opacity-50`}
                            disabled={isGenerating || !inputText.trim() || cooldownRemaining > 0}
                            style={{ boxShadow: '0 0 30px rgba(255,255,255,0.15)' }}
                        >
                            {cooldownRemaining > 0 ? (
                                <>
                                    <iconify-icon icon="solar:clock-circle-linear" width="18"></iconify-icon>
                                    Wait {cooldownRemaining}s
                                </>
                            ) : (
                                <>
                                    <iconify-icon icon="solar:magic-stick-3-bold" width="18"></iconify-icon>
                                    Generate Post
                                </>
                            )}
                        </button>

                        <div className={`absolute inset-0 w-full h-full bg-[#18181b] border border-white/10 rounded-full flex items-center px-6 transition-all duration-500 z-20 ${isGenerating ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'}`}>
                            <div className="flex items-center gap-3 flex-1 min-w-0">
                                <iconify-icon icon="solar:spinner-linear" width="20" className="animate-spin text-[#3B82F6] flex-shrink-0"></iconify-icon>
                                <div className="flex flex-col min-w-0">
                                    <span className="text-sm font-medium text-white truncate">{generationStep || 'Generating...'}</span>
                                    <div className="w-32 h-1 bg-white/5 rounded-full mt-1 overflow-hidden">
                                        <div
                                            className="h-full bg-[#3B82F6] rounded-full transition-all duration-500 ease-out"
                                            style={{ width: `${generationProgress}%` }}
                                        ></div>
                                    </div>
                                </div>
                            </div>

                            <button
                                onClick={handleCancelGeneration}
                                className="ml-auto flex items-center gap-2 px-3 py-1.5 bg-white/5 hover:bg-red-500/10 text-[#888888] hover:text-red-400 rounded-lg text-xs font-medium transition-all border border-white/5 hover:border-red-500/20"
                            >
                                <iconify-icon icon="solar:close-circle-linear" width="14"></iconify-icon>
                                Cancel
                            </button>
                        </div>
                    </div>

                    {/* Result Section */}
                    <div className={`w-full flex-col transition-all duration-500 transform ${showResult ? 'flex opacity-100 translate-y-0' : 'hidden opacity-0 translate-y-4'}`}>

                        {/* Transcript Section - Completely Separate */}
                        {transcript && activeTab === 'youtube' && (
                            <div className="w-full mb-8 bg-[#0a0a0a]/90 border border-white/5 rounded-[23px] overflow-hidden backdrop-blur-xl relative">
                                <div className="absolute inset-0 rounded-[23px] bg-gradient-to-b from-white/10 to-transparent opacity-30 pointer-events-none"></div>

                                <button
                                    onClick={() => setIsTranscriptExpanded(!isTranscriptExpanded)}
                                    className="w-full p-5 sm:p-6 flex items-center justify-between text-sm font-medium text-white hover:bg-white/5 transition-colors relative z-10"
                                >
                                    <span className="flex items-center gap-3">
                                        <iconify-icon icon="solar:document-text-linear" width="20"></iconify-icon>
                                        Video Transcript
                                    </span>
                                    <iconify-icon icon={isTranscriptExpanded ? "solar:alt-arrow-up-linear" : "solar:alt-arrow-down-linear"} width="20"></iconify-icon>
                                </button>

                                {isTranscriptExpanded && (
                                    <div className="p-5 sm:p-6 pt-0 border-t border-white/5 bg-transparent relative z-10">
                                        <div className="max-h-80 overflow-y-auto custom-scrollbar text-sm text-gray-300 whitespace-pre-wrap leading-relaxed pr-4 font-inter mt-4">
                                            {transcript}
                                        </div>
                                        <div className="flex justify-end mt-6">
                                            <button
                                                onClick={() => {
                                                    navigator.clipboard.writeText(transcript);
                                                    setIsCopied(true);
                                                    setTimeout(() => setIsCopied(false), 2000);
                                                }}
                                                className="flex items-center gap-2 text-xs font-medium text-white bg-white/10 hover:bg-white/20 px-4 py-2.5 rounded-xl transition-all hover:scale-105"
                                            >
                                                <iconify-icon icon={isCopied ? "solar:check-circle-bold" : "solar:copy-linear"} width="16"></iconify-icon>
                                                {isCopied ? "Copied" : "Copy Transcript"}
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Post Preview Section */}
                        {generatedPost && (
                            <>
                                <div className="flex flex-wrap sm:flex-nowrap items-center justify-between mb-3 w-full gap-y-2">
                                    <div className="flex items-center gap-1.5 sm:gap-2 ml-1 sm:ml-2">
                                        <span className="text-[9px] sm:text-[10px] uppercase tracking-widest text-[#888888] font-medium">Result</span>
                                        {postSource === 'template' && (
                                            <span className="text-[8px] sm:text-[9px] whitespace-nowrap uppercase tracking-wider font-semibold px-1.5 sm:px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/20">
                                                Template Assist
                                            </span>
                                        )}
                                        {postSource === 'ai' && (
                                            <span className="text-[8px] sm:text-[9px] whitespace-nowrap uppercase tracking-wider font-semibold px-1.5 sm:px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/20">
                                                AI Generated
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex bg-[#18181b]/50 backdrop-blur-md rounded-full border border-white/5 p-1 gap-1">
                                        <button onClick={() => setPreviewTab('linkedin')} className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs transition-colors ${previewTab === 'linkedin' ? 'bg-[#0A66C2]/20 text-[#0A66C2]' : 'text-[#888888] hover:text-white'}`}>
                                            <iconify-icon icon="logos:linkedin-icon" width="12"></iconify-icon> LinkedIn
                                        </button>
                                        <button onClick={() => setPreviewTab('twitter')} className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs transition-colors ${previewTab === 'twitter' ? 'bg-white/10 text-white' : 'text-[#888888] hover:text-white'}`}>
                                            <iconify-icon icon="pajamas:twitter" width="12"></iconify-icon>
                                        </button>
                                        <button onClick={() => setPreviewTab('reddit')} className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs transition-colors ${previewTab === 'reddit' ? 'bg-[#FF4500]/20 text-[#FF4500]' : 'text-[#888888] hover:text-white'}`}>
                                            <iconify-icon icon="logos:reddit-icon" width="12"></iconify-icon> Reddit
                                        </button>
                                    </div>
                                </div>

                                <div className="relative rounded-3xl p-[1px] mb-4">
                                    <div className="absolute inset-0 rounded-3xl bg-gradient-to-b from-white/10 to-transparent opacity-30 pointer-events-none"></div>
                                    <div className="relative bg-[#0a0a0a]/90 backdrop-blur-xl rounded-[23px] w-full p-5 sm:p-6 border border-white/5">

                                        <div className="flex items-center gap-3 mb-4">
                                            <div className="w-10 h-10 rounded-full overflow-hidden border border-white/10 flex-shrink-0">
                                                {user.user_metadata?.avatar_url ? (
                                                    <img
                                                        src={user.user_metadata.avatar_url}
                                                        alt="User Avatar"
                                                        className="w-full h-full object-cover"
                                                        referrerPolicy="no-referrer"
                                                        onError={(e) => {
                                                            e.target.onerror = null;
                                                            e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(user.user_metadata?.full_name || user.email)}&background=random`;
                                                        }}
                                                    />
                                                ) : (
                                                    <div className="w-full h-full bg-white/10 flex items-center justify-center text-xs text-white font-medium">
                                                        {(user?.user_metadata?.full_name?.[0] || user?.email?.[0] || "U").toUpperCase()}
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="text-sm font-medium text-white flex items-center gap-1">
                                                    {user?.user_metadata?.full_name || user?.email?.split('@')[0] || "User"}
                                                    <iconify-icon icon="solar:verified-check-circle-linear" width="14" className="text-[#3B82F6]"></iconify-icon>
                                                </span>
                                                <span className="text-xs text-[#888888]">@{user?.user_metadata?.full_name?.toLowerCase().replace(/\s+/g, '_') || user?.email?.split('@')[0] || "user"}</span>
                                            </div>
                                            <iconify-icon icon="solar:menu-dots-bold" width="16" className="text-[#888888] ml-auto"></iconify-icon>
                                        </div>

                                        <div className="text-sm text-gray-200 leading-relaxed mb-4 whitespace-pre-wrap font-inter">
                                            {typeof generatedPost === 'string'
                                                ? generatedPost
                                                : (generatedPost[previewTab] || generatedPost.linkedin || JSON.stringify(generatedPost, null, 2))}
                                        </div>

                                        <div className="relative group/image mb-4">
                                            {previewImage && (
                                                <div className="w-full h-32 sm:h-48 rounded-xl overflow-hidden relative border border-white/5 bg-[#18181b]">
                                                    <img src={previewImage} alt="Post image" className="w-full h-full object-cover" />
                                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/image:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                                        <button
                                                            onClick={() => fileInputRef.current?.click()}
                                                            className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white hover:bg-white/30 transition-all"
                                                            title="Change Image"
                                                        >
                                                            <iconify-icon icon="solar:camera-linear" width="18"></iconify-icon>
                                                        </button>
                                                        <button
                                                            onClick={() => {
                                                                setPreviewImage(null);
                                                                setSelectedImageFile(null);
                                                            }}
                                                            className="w-8 h-8 rounded-full bg-red-500/20 backdrop-blur-md flex items-center justify-center text-red-400 hover:bg-red-500/30 transition-all"
                                                            title="Remove Image"
                                                        >
                                                            <iconify-icon icon="solar:trash-bin-trash-linear" width="18"></iconify-icon>
                                                        </button>
                                                    </div>
                                                </div>
                                            )}

                                            {!previewImage && (
                                                <button
                                                    onClick={() => fileInputRef.current?.click()}
                                                    className="w-full h-24 rounded-xl border-2 border-dashed border-white/5 hover:border-white/10 flex flex-col items-center justify-center gap-2 text-[#888888] hover:text-white transition-all hover:bg-white/5"
                                                >
                                                    <iconify-icon icon="solar:upload-minimalistic-linear" width="24"></iconify-icon>
                                                    <span className="text-[10px]">Add Image</span>
                                                </button>
                                            )}

                                            <input
                                                type="file"
                                                ref={fileInputRef}
                                                className="hidden"
                                                accept="image/*"
                                                onChange={(e) => {
                                                    const file = e.target.files?.[0];
                                                    if (file) {
                                                        setSelectedImageFile(file);
                                                        setPreviewImage(URL.createObjectURL(file));
                                                    }
                                                }}
                                            />
                                        </div>

                                        <div className="flex items-center gap-4 text-[#888888] text-xs">
                                            <button className="flex items-center gap-1.5 hover:text-[#3B82F6] transition-colors"><iconify-icon icon="solar:chat-round-linear" width="16"></iconify-icon> 24</button>
                                            <button className="flex items-center gap-1.5 hover:text-green-500 transition-colors"><iconify-icon icon="solar:round-transfer-horizontal-linear" width="16"></iconify-icon> 12</button>
                                            <button className="flex items-center gap-1.5 hover:text-red-500 transition-colors"><iconify-icon icon="solar:heart-linear" width="16"></iconify-icon> 148</button>

                                            <span className="ml-auto font-medium">
                                                {(typeof generatedPost === 'string' ? generatedPost : (generatedPost[previewTab] || generatedPost.linkedin || JSON.stringify(generatedPost, null, 2)))?.length || 0} / {charCount} characters
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 justify-end mt-2">
                                    <button onClick={handleRegenerate} disabled={isRegenerating} className="px-4 py-2 rounded-full bg-[#18181b] border border-white/5 text-xs text-[#888888] hover:text-white hover:bg-white/5 flex items-center gap-2 transition-all disabled:opacity-50 w-28 justify-center">
                                        <iconify-icon icon="solar:refresh-linear" width="14" className={isRegenerating ? "animate-spin text-white" : ""}></iconify-icon>
                                        {isRegenerating ? "Wait..." : "Regenerate"}
                                    </button>
                                    <button onClick={handleSave} disabled={isSaved} className="px-4 py-2 rounded-full bg-[#18181b] border border-white/5 text-xs text-[#888888] hover:text-white hover:bg-white/5 flex items-center gap-2 transition-all disabled:opacity-100 disabled:bg-green-500/10 disabled:text-green-500 disabled:border-green-500/20 w-24 justify-center">
                                        <iconify-icon icon={isSaved ? "solar:check-circle-linear" : "solar:bookmark-linear"} width="14"></iconify-icon>
                                        {isSaved ? "Saved!" : "Save"}
                                    </button>
                                    <button onClick={handleCopy} disabled={isCopied} className="px-4 py-2 rounded-full bg-white/10 border border-white/10 text-xs text-white hover:bg-white/20 flex items-center gap-2 transition-all disabled:opacity-100 disabled:bg-white disabled:text-black w-24 justify-center">
                                        <iconify-icon icon={isCopied ? "solar:check-circle-bold" : "solar:copy-linear"} width="14"></iconify-icon>
                                        {isCopied ? "Copied!" : "Copy"}
                                    </button>
                                </div>
                            </>
                        )}
                    </div>

                </div>
            </main>

            {/* Library Drawer */}
            <div className={`fixed inset-0 z-50 ${isLibraryOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'} transition-opacity duration-300`}>
                <div className={`absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${isLibraryOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`} onClick={() => setIsLibraryOpen(false)}></div>
                <div className={`absolute top-0 right-0 bottom-0 w-full max-w-sm sm:max-w-md bg-[#0a0a0a] border-l border-white/10 transform transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] flex flex-col ${isLibraryOpen ? 'translate-x-0 pointer-events-auto' : 'translate-x-full pointer-events-none'}`}>

                    <div className="flex items-center justify-between p-6 border-b border-white/5 bg-[#18181b]/50">
                        <div>
                            <h2 className="text-lg font-medium text-white mb-0.5">Library</h2>
                            <p className="text-xs text-[#888888]">{savedPosts.length} saved posts</p>
                        </div>
                        <button onClick={() => setIsLibraryOpen(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 text-[#888888] hover:text-white transition-colors">
                            <iconify-icon icon="solar:close-circle-linear" width="20"></iconify-icon>
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 sm:p-6 custom-scrollbar flex flex-col gap-4">
                        {isLoadingLibrary ? (
                            <>
                                {[1, 2, 3].map(i => (
                                    <div key={i} className="bg-[#18181b] border border-white/5 rounded-2xl p-4 flex flex-col gap-3 animate-pulse">
                                        <div className="flex items-center gap-2">
                                            <div className="w-6 h-6 rounded-full bg-white/10"></div>
                                            <div className="h-3 w-20 bg-white/10 rounded"></div>
                                            <div className="h-2 w-10 bg-white/5 rounded ml-auto"></div>
                                        </div>
                                        <div className="space-y-2 mt-2">
                                            <div className="h-2 w-full bg-white/10 rounded"></div>
                                            <div className="h-2 w-5/6 bg-white/10 rounded"></div>
                                            <div className="h-2 w-4/6 bg-white/10 rounded"></div>
                                        </div>
                                        <div className="w-full h-24 bg-white/5 rounded-lg mt-2"></div>
                                        <div className="flex justify-between mt-3 pt-3 border-t border-white/5">
                                            <div className="h-3 w-12 bg-white/10 rounded"></div>
                                            <div className="h-3 w-12 bg-white/10 rounded"></div>
                                        </div>
                                    </div>
                                ))}
                            </>
                        ) : savedPosts.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-full text-[#888888] opacity-60">
                                <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4 border border-white/10">
                                    <iconify-icon icon="solar:folder-with-files-linear" width="28"></iconify-icon>
                                </div>
                                <p className="text-sm font-medium text-white mb-1">Your library is empty</p>
                                <p className="text-xs text-center max-w-[200px]">Posts you save will appear here for quick access.</p>
                            </div>
                        ) : (
                            savedPosts.map(post => (
                                <div key={post.id} className="bg-[#18181b] border border-white/5 hover:border-white/10 transition-colors rounded-2xl p-5 group flex flex-col shadow-lg">
                                    <div className="flex items-center gap-2 mb-4">
                                        <div className="w-6 h-6 rounded-full bg-white/5 flex items-center justify-center text-white border border-white/10">
                                            <iconify-icon icon={post.platform === 'linkedin' ? 'logos:linkedin-icon' : post.platform === 'twitter' ? 'pajamas:twitter' : 'logos:reddit-icon'} width="12"></iconify-icon>
                                        </div>
                                        <span className="text-xs font-medium text-white capitalize">{post.platform}</span>
                                        <span className="text-[10px] text-[#888888] ml-auto">{post.chars} chars</span>
                                    </div>

                                    <p className="text-xs text-white/80 whitespace-pre-wrap leading-relaxed line-clamp-5 mb-4">{post.content}</p>

                                    {post.image_url && (
                                        <div className="w-full h-24 rounded-lg overflow-hidden border border-white/5 mb-4 opacity-80 group-hover:opacity-100 transition-opacity">
                                            <img src={post.image_url} alt="Saved content" className="w-full h-full object-cover" />
                                        </div>
                                    )}

                                    <div className="flex items-center gap-3 mt-auto pt-4 border-t border-white/5">
                                        <button
                                            onClick={() => handleCopyPost(post.id, post.content)}
                                            className={`flex items-center gap-1.5 text-xs transition-colors font-medium ${copiedPostId === post.id ? 'text-green-500' : 'text-[#888888] hover:text-white'}`}
                                        >
                                            <iconify-icon icon={copiedPostId === post.id ? "solar:check-circle-bold" : "solar:copy-linear"} width="14"></iconify-icon>
                                            {copiedPostId === post.id ? "Copied" : "Copy"}
                                        </button>
                                        <button
                                            onClick={() => confirmDeletePost(post.id)}
                                            className="flex items-center gap-1.5 text-xs text-[#888888] hover:text-red-500 transition-colors ml-auto font-medium"
                                        >
                                            <iconify-icon icon="solar:trash-bin-trash-linear" width="14"></iconify-icon> Delete
                                        </button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            {/* Upgrade Modal */}
            {isUpgradeModalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsUpgradeModalOpen(false)}></div>
                    <div className="relative w-full max-w-sm rounded-3xl p-[1px] bg-gradient-to-br from-[#3B82F6]/50 via-white/5 to-transparent animate-in fade-in zoom-in duration-300">
                        <div className="bg-[#18181b] rounded-[23px] p-8 text-center">
                            <div className="w-16 h-16 rounded-full bg-[#3B82F6]/10 border border-[#3B82F6]/20 flex items-center justify-center mx-auto mb-6">
                                <iconify-icon icon="solar:crown-minimalistic-bold-duotone" width="32" className="text-[#3B82F6]"></iconify-icon>
                            </div>
                            <h3 className="text-xl text-white font-medium mb-1">Upgrade to Pro</h3>
                            <div className="text-[#3B82F6] text-lg font-bold mb-4">₨1499 / month</div>
                            <p className="text-xs text-[#888888] mb-8">
                                The <span className="text-white font-medium">{upgradeFeature}</span> feature is only available for serious creators. Get full access and scale your presence.
                            </p>

                            <div className="mt-8 flex flex-col gap-3 mb-8">
                                {[
                                    '50 posts per day',
                                    'YouTube to post (2/day, 10/month)',
                                    'All platforms (LinkedIn, X, Reddit)',
                                    'Faster generation & Full quality',
                                    'Full Library access'
                                ].map((item, i) => (
                                    <div key={i} className="flex items-center gap-2 text-left text-[11px] text-[#888888]">
                                        <iconify-icon icon="solar:check-circle-bold" className="text-[#3B82F6]"></iconify-icon>
                                        {item}
                                    </div>
                                ))}
                            </div>

                            <div className="flex flex-col gap-3">
                                <button
                                    onClick={() => {
                                        setIsUpgradeModalOpen(false);
                                        setIsPaymentModalOpen(true);
                                    }}
                                    className="w-full bg-[#3B82F6] text-white rounded-full py-3 text-sm font-bold hover:bg-[#3B82F6]/90 transition-colors shadow-lg shadow-[#3B82F6]/20"
                                >
                                    Get Pro Now
                                </button>
                                <button
                                    onClick={() => setIsUpgradeModalOpen(false)}
                                    className="w-full bg-white/5 text-[#888888] rounded-full py-3 text-sm font-medium hover:bg-white/10 transition-colors border border-white/5"
                                >
                                    Maybe Later
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Logout Modal */}
            {isLogoutModalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
                    <div className="bg-[#18181b] border border-white/10 rounded-2xl p-6 w-full max-w-sm flex flex-col gap-4 shadow-2xl">
                        <h3 className="text-lg font-semibold text-white">Log Out</h3>
                        <p className="text-sm text-[#888888]">Are you sure you want to log out? You'll need to log back in to access your library and generate new posts.</p>
                        <div className="flex gap-3 mt-2">
                            <button onClick={() => setIsLogoutModalOpen(false)} className="flex-1 py-2 rounded-xl border border-white/10 text-white font-medium hover:bg-white/5 transition-colors">Cancel</button>
                            <button onClick={handleLogout} className="flex-1 py-2 rounded-xl bg-red-500/10 text-red-500 border border-red-500/20 font-medium hover:bg-red-500/20 transition-colors">Log Out</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Undo Toast */}
            {showUndoToast && (
                <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] bg-[#18181b] border border-white/10 rounded-full px-4 py-3 flex items-center gap-4 shadow-2xl animate-in slide-in-from-bottom-5 duration-300">
                    <span className="text-sm text-white font-medium flex items-center gap-2">
                        <iconify-icon icon="solar:trash-bin-trash-linear" width="16" className="text-red-500"></iconify-icon>
                        Post deleted
                    </span>
                    <div className="w-[1px] h-4 bg-white/10"></div>
                    <button onClick={handleUndoDelete} className="text-sm text-[#3B82F6] font-medium hover:text-[#60A5FA] transition-colors flex items-center gap-1.5">
                        <iconify-icon icon="solar:undo-left-round-linear" width="16"></iconify-icon>
                        Undo
                    </button>
                </div>
            )}
            {/* Payment Modal */}
            {isPaymentModalOpen && <PaymentModal onClose={() => setIsPaymentModalOpen(false)} />}
        </section>
    );
}
