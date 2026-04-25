import React, { useState, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../utils/supabase';

gsap.registerPlugin(ScrollTrigger);

export default function AIPostGenerator() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('idea');
  const [emojiOn, setEmojiOn] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [tone, setTone] = useState('Professional');
  const [isToneOpen, setIsToneOpen] = useState(false);
  const [charCount, setCharCount] = useState(250);
  const [previewTab, setPreviewTab] = useState('linkedin');
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [previewImage, setPreviewImage] = useState("https://hoirqrkdgbmvpwutwuwj.supabase.co/storage/v1/object/public/assets/assets/724142aa-44a6-48d3-9cf3-761e00d05b78_1600w.jpg");
  
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [isLoadingLibrary, setIsLoadingLibrary] = useState(false);
  const [savedPosts, setSavedPosts] = useState([]);
  const [copiedPostId, setCopiedPostId] = useState(null);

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
        const dist = Math.abs(i - Math.floor(numBars/2)) / Math.floor(numBars/2);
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

  // Fetch saved posts from database on component mount
  useEffect(() => {
    if (user) {
        const fetchSavedPosts = async () => {
            const { data, error } = await supabase
                .from('posts')
                .select('*')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false });
            
            if (error) {
                console.error('Error fetching saved posts:', error);
                // Optional: alert(`Error fetching posts: ${error.message}`);
            } else if (data) {
                setSavedPosts(data);
            }
        };
        fetchSavedPosts();
    }
  }, [user]);

  const handleGenerate = async () => {
      setErrorMsg('');
      if (!inputText.trim()) {
          setErrorMsg('Please enter an idea or a video URL to generate a post.');
          return;
      }

      setIsGenerating(true);
      setShowResult(false);
      
      try {
          const payload = {
              [activeTab === 'idea' ? 'idea' : 'url']: inputText,
              tone: tone,
              chars: charCount,
              emoji: emojiOn
          };
          
          // Call Supabase Edge Function
          const { data, error } = await supabase.functions.invoke('generate-post', {
              body: payload
          });

          if (error) throw error;
          
          if (data.transcript) {
              let cleanTranscript = data.transcript;
              try {
                  // Convert JSON format to clean readable text if necessary
                  const parsed = typeof data.transcript === 'string' ? JSON.parse(data.transcript) : data.transcript;
                  if (parsed && parsed.content && Array.isArray(parsed.content)) {
                      cleanTranscript = parsed.content.map(item => item.text).join(' ');
                  } else if (Array.isArray(parsed)) {
                      cleanTranscript = parsed.map(item => item.text).join(' ');
                  }
              } catch (e) {
                  // Keep as is if parsing fails
              }

              setTranscript(cleanTranscript);
              setIsTranscriptExpanded(true);
              
              // Store transcript in the database if user is logged in
              if (user) {
                  const { error: dbError } = await supabase.from('transcripts').insert({
                      user_id: user.id,
                      video_url: inputText,
                      transcript_text: cleanTranscript
                  });
                  if (dbError) console.error("Failed to save transcript to DB:", dbError);
              }
          } else {
              setTranscript('');
          }

          // Handle generated post
          if (data.post || data.generated_post) {
              setGeneratedPost(data.post || data.generated_post);
          } else if (!data.transcript) {
              setGeneratedPost(JSON.stringify(data));
          } else {
              setGeneratedPost('');
          }
          
          setShowResult(true);
      } catch (err) {
          setErrorMsg(err.message || 'Something went wrong while generating.');
      } finally {
          setIsGenerating(false);
      }
  };

  const handleRegenerate = async () => {
      setIsRegenerating(true);
      await handleGenerate();
      setIsRegenerating(false);
  };

  const handleSave = async () => {
      setIsSaved(true);
      
      const currentPostContent = typeof generatedPost === 'string' 
          ? generatedPost 
          : (generatedPost[previewTab] || generatedPost.linkedin || JSON.stringify(generatedPost));

      const newPost = {
          user_id: user?.id,
          platform: previewTab,
          content: currentPostContent,
          image_url: previewImage,
          chars: currentPostContent.length
      };
      
      const { data, error } = await supabase.from('posts').insert([newPost]).select('*').single();
      
      if (error) {
          console.error("Failed to save post:", error);
          alert(`Supabase Error: ${error.message} \nDetails: ${error.details || ''}`);
      } else if (data) {
          setSavedPosts([data, ...savedPosts]);
      } else {
          // fallback
          setSavedPosts([{ ...newPost, id: Date.now() }, ...savedPosts]);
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
          const url = URL.createObjectURL(file);
          setPreviewImage(url);
      }
  };

  const handleLogout = () => {
      logout();
      navigate('/');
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

        <div className="absolute top-4 right-4 sm:top-8 sm:right-8 z-40 flex items-center gap-3">
            {user && (
                <div className="hidden sm:flex items-center gap-2 pr-3 border-r border-white/10">
                    <img src={user.avatar} alt="User Avatar" className="w-7 h-7 rounded-full object-cover border border-white/10" />
                    <span className="text-xs font-medium text-white">{user.name}</span>
                    <button onClick={handleLogout} className="ml-2 text-xs text-[#888888] hover:text-white transition-colors" title="Logout">
                        <iconify-icon icon="solar:logout-2-linear" width="16"></iconify-icon>
                    </button>
                </div>
            )}
            {/* Mobile Logout */}
            {user && (
                <button onClick={handleLogout} className="sm:hidden flex items-center justify-center w-9 h-9 bg-[#18181b] border border-white/10 hover:border-white/20 rounded-xl text-sm text-[#888888] hover:text-white transition-colors">
                    <iconify-icon icon="solar:logout-2-linear" width="16"></iconify-icon>
                </button>
            )}
            <button onClick={handleOpenLibrary} className="flex items-center gap-2 px-3 sm:px-4 py-2 sm:h-9 bg-[#18181b] border border-white/10 hover:border-white/20 rounded-xl text-sm text-white transition-all hover:bg-white/5 group shadow-lg">
                <iconify-icon icon="solar:folder-with-files-linear" width="16" className="text-[#888888] group-hover:text-white transition-colors"></iconify-icon>
                <span className="font-medium hidden sm:inline">Library</span>
                <span className="flex items-center justify-center min-w-5 h-5 px-1.5 bg-white/10 text-white text-[10px] font-medium rounded-full ml-1">{savedPosts.length}</span>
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
                        <div className="w-12 h-12 rounded-full overflow-hidden mb-6 border border-white/10 flex-shrink-0 relative group">
                        <div className="absolute inset-0 bg-black/40 group-hover:bg-transparent transition-colors z-10"></div>
                        <img src="https://hoirqrkdgbmvpwutwuwj.supabase.co/storage/v1/object/public/assets/assets/fa51902b-c2a4-4c33-a96e-a8f1ef67edc6_800w.jpg" alt="App Logo" className="w-full h-full object-cover" />
                    </div>
                    
                    <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-white mb-3 text-center flex flex-wrap justify-center gap-x-2 leading-tight">
                        <div className="overflow-hidden inline-block"><span className="reveal-text inline-block transform translate-y-full">Generate</span></div>
                        <div className="overflow-hidden inline-block"><span className="reveal-text inline-block transform translate-y-full">better</span></div>
                        <div className="overflow-hidden inline-block"><span className="reveal-text inline-block transform translate-y-full">posts</span></div>
                        <div className="overflow-hidden inline-block"><span className="reveal-text inline-block transform translate-y-full">with</span></div>
                        <div className="overflow-hidden inline-block"><span className="reveal-text inline-block transform translate-y-full text-[#3B82F6]">AI</span></div>
                    </h1>
                    <p id="hero-subtitle" className="text-sm text-[#888888] text-center max-w-md opacity-0">Transform your scattered ideas into engaging social media content instantly.</p>
                </div>

                <div className="flex p-1 bg-[#18181b]/50 backdrop-blur-md rounded-full border border-white/5 mb-8 relative w-full sm:w-auto">
                    <div className={`absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] bg-white/10 rounded-full transition-transform duration-300 ease-out ${activeTab === 'youtube' ? 'translate-x-[calc(100%+2px)]' : 'translate-x-0'}`}></div>
                    <button 
                        className={`relative z-10 flex-1 sm:w-32 py-2 text-xs font-medium transition-colors ${activeTab === 'idea' ? 'text-white' : 'text-[#888888] hover:text-white'}`}
                        onClick={() => setActiveTab('idea')}
                    >
                        Write Idea
                    </button>
                    <button 
                        className={`relative z-10 flex-1 sm:w-32 py-2 text-xs font-medium transition-colors ${activeTab === 'youtube' ? 'text-white' : 'text-[#888888] hover:text-white'}`}
                        onClick={() => setActiveTab('youtube')}
                    >
                        YouTube Link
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

                        <div className="flex items-center justify-between px-4 py-3 bg-black/20 border-t border-white/5 gap-2 overflow-visible custom-scrollbar rounded-b-[23px]">
                            
                            <div className="relative flex items-center">
                                <span className="text-[10px] text-[#888888] mr-2">Tone:</span>
                                <button onClick={() => setIsToneOpen(!isToneOpen)} className="flex items-center gap-2 px-3 py-1.5 rounded-full hover:bg-white/5 transition-colors text-xs text-[#888888] hover:text-white flex-shrink-0">
                                    <span>{tone}</span>
                                    <iconify-icon icon="solar:alt-arrow-down-linear" width="14"></iconify-icon>
                                </button>
                                {isToneOpen && (
                                    <div className="absolute bottom-full left-0 mb-2 w-32 bg-[#18181b] border border-white/10 rounded-xl shadow-2xl z-[100] overflow-hidden">
                                        {['Professional', 'Casual', 'Funny', 'Bold'].map(t => (
                                            <button 
                                                key={t}
                                                onClick={() => { setTone(t); setIsToneOpen(false); }}
                                                className="w-full text-left px-3 py-2 text-xs text-[#888888] hover:text-white hover:bg-white/5 transition-colors"
                                            >
                                                {t}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="w-px h-4 bg-white/5 flex-shrink-0 mx-1"></div>

                            <div className="flex items-center gap-2 px-2 flex-shrink-0 w-32 sm:w-40">
                                <span className="text-[10px] text-[#888888]">Chars: {charCount}</span>
                                <input 
                                    type="range" 
                                    min="100" 
                                    max="1000" 
                                    value={charCount} 
                                    onChange={(e) => setCharCount(e.target.value)}
                                    className="flex-1 h-1 bg-white/10 rounded-full appearance-none outline-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:rounded-full cursor-pointer"
                                    style={{
                                        background: `linear-gradient(to right, #3B82F6 ${(charCount - 100) / 900 * 100}%, rgba(255,255,255,0.1) ${(charCount - 100) / 900 * 100}%)`
                                    }}
                                />
                            </div>

                            <div className="w-px h-4 bg-white/5 flex-shrink-0 mx-1"></div>

                            <button className="flex items-center gap-2 px-2 group flex-shrink-0" onClick={() => setEmojiOn(!emojiOn)}>
                                <span className="text-[10px] text-[#888888] group-hover:text-white transition-colors">Emoji</span>
                                <iconify-icon icon="solar:emoji-funny-circle-linear" width="16" className="text-[#888888] group-hover:text-white transition-colors"></iconify-icon>
                                <div className={`w-7 h-4 rounded-full relative transition-colors ${emojiOn ? 'bg-[#3B82F6]' : 'bg-white/10'}`}>
                                    <div className={`absolute top-0.5 w-3 h-3 rounded-full transition-transform ${emojiOn ? 'right-0.5 bg-white translate-x-0' : 'right-0.5 bg-[#888888] -translate-x-[12px]'}`}></div>
                                </div>
                            </button>
                        </div>
                    </div>
                </div>

                <div className="w-full relative h-12 flex justify-center items-center mb-12">
                    <button 
                        onClick={handleGenerate}
                        className={`absolute inset-0 w-full h-full bg-white text-black text-sm font-medium rounded-full flex items-center justify-center gap-2 hover:scale-[1.02] transition-all duration-300 z-10 ${isGenerating ? 'opacity-0 pointer-events-none' : 'opacity-100 pointer-events-auto'}`} 
                        style={{ boxShadow: '0 0 24px rgba(255,255,255,0.15)' }}
                    >
                        <iconify-icon icon="solar:magic-stick-3-linear" width="18"></iconify-icon>
                        Generate Post
                    </button>
                    
                    <div className={`absolute inset-0 w-full h-full bg-[#18181b]/80 backdrop-blur-md border border-white/10 rounded-full flex items-center justify-center gap-3 text-sm text-white transition-all duration-300 z-0 ${isGenerating ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
                        <iconify-icon icon="solar:spinner-linear" width="18" className="animate-spin text-[#3B82F6]"></iconify-icon>
                        Generating...
                    </div>
                </div>

                {/* Result Section */}
                <div className={`w-full flex-col transition-all duration-500 transform ${showResult ? 'flex opacity-100 translate-y-0' : 'hidden opacity-0 translate-y-4'}`}>
                    
                    {/* Transcript Section - Completely Separate */}
                    {transcript && (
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
                            <div className="flex items-center justify-between mb-3 w-full">
                                <span className="text-[10px] uppercase tracking-widest text-[#888888] font-medium ml-2">Result</span>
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
                                        <img src={user?.user_metadata?.avatar_url || "https://hoirqrkdgbmvpwutwuwj.supabase.co/storage/v1/object/public/assets/assets/2f563338-39fa-47ea-9761-658d4f3f84db_800w.jpg"} alt="User Avatar" className="w-10 h-10 rounded-full object-cover grayscale opacity-90 border border-white/10" />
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

                                    <div className="w-full h-32 sm:h-48 rounded-xl overflow-hidden relative mb-4 border border-white/5 group">
                                       <div className="absolute inset-0 bg-black/20 group-hover:bg-black/50 transition-colors z-10 flex items-center justify-center opacity-0 group-hover:opacity-100">
                                           <button onClick={() => fileInputRef.current?.click()} className="px-4 py-2 rounded-full bg-white/10 backdrop-blur-md text-white text-xs font-medium flex items-center gap-2 hover:bg-white/20 hover:scale-[1.02] transition-all border border-white/10 shadow-lg">
                                               <iconify-icon icon="solar:camera-linear"></iconify-icon> Upload Image
                                           </button>
                                       </div>
                                       <img src={previewImage} alt="Post image" className="w-full h-full object-cover" />
                                       <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} />
                                    </div>

                                    <div className="flex items-center gap-6 text-[#888888] text-xs">
                                        <button className="flex items-center gap-1.5 hover:text-[#3B82F6] transition-colors"><iconify-icon icon="solar:chat-round-linear" width="16"></iconify-icon> 24</button>
                                        <button className="flex items-center gap-1.5 hover:text-green-500 transition-colors"><iconify-icon icon="solar:round-transfer-horizontal-linear" width="16"></iconify-icon> 12</button>
                                        <button className="flex items-center gap-1.5 hover:text-red-500 transition-colors"><iconify-icon icon="solar:heart-linear" width="16"></iconify-icon> 148</button>
                                        <button className="flex items-center gap-1.5 hover:text-white transition-colors ml-auto"><iconify-icon icon="solar:chart-linear" width="16"></iconify-icon> 4.2k</button>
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
                                        onClick={() => setSavedPosts(savedPosts.filter(p => p.id !== post.id))}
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
    </section>
  );
}
