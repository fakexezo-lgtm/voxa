import React from "react";

export default function AIPostGenerator() {
    const html = `<section class="bg-[#030303] text-[#888888] font-sans antialiased selection:bg-[#3B82F6]/30 overflow-x-hidden min-h-screen">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&amp;display=swap" rel="stylesheet">

<div id="bg-v-bars" class="fixed inset-0 z-0 flex items-end justify-center gap-[2px] sm:gap-1 opacity-40 pointer-events-none">
        <!-- Bars injected via JS -->
    </div>

<div class="fixed inset-0 pointer-events-none z-0 flex justify-center items-center">
        <div class="w-full max-w-2xl aspect-square bg-[#3B82F6]/20 blur-[120px] rounded-full mix-blend-screen transform -translate-y-1/4"></div>
    </div>

<div class="fixed inset-0 pointer-events-none z-0 flex justify-center">
        <div class="w-full max-w-5xl border-x border-white/5 relative h-full">
            <!-- Mini corner squares -->
            <div class="absolute top-0 -left-[2.5px] w-[4px] h-[4px] bg-white/20"></div>
            <div class="absolute top-0 -right-[2.5px] w-[4px] h-[4px] bg-white/20"></div>
            <div class="absolute bottom-0 -left-[2.5px] w-[4px] h-[4px] bg-white/20"></div>
            <div class="absolute bottom-0 -right-[2.5px] w-[4px] h-[4px] bg-white/20"></div>
            <!-- Midpoint squares -->
            <div class="absolute top-1/2 -left-[2.5px] w-[4px] h-[4px] bg-white/10"></div>
            <div class="absolute top-1/2 -right-[2.5px] w-[4px] h-[4px] bg-white/10"></div>
        </div>
    </div>

<nav class="fixed bottom-0 left-0 right-0 h-16 sm:h-auto sm:top-0 sm:bottom-0 sm:w-20 border-t sm:border-t-0 sm:border-r border-white/5 flex sm:flex-col items-center justify-around sm:justify-start sm:py-8 z-30 bg-[#030303]/80 backdrop-blur-xl">
        <button class="w-10 h-10 flex items-center justify-center rounded-xl text-[#888888] hover:text-white transition-colors">
            <iconify-icon icon="solar:home-2-linear" width="24" height="24" style="stroke-width: 1.5px;"></iconify-icon>
        </button>
        <!-- Highlighted Active Button -->
        <button class="relative w-10 h-10 flex items-center justify-center rounded-xl text-white sm:mt-4 group">
            <div class="absolute inset-0 bg-[#3B82F6]/10 rounded-xl blur-md group-hover:bg-[#3B82F6]/20 transition-all"></div>
            <div class="absolute inset-0 bg-[#18181b] border border-white/10 rounded-xl"></div>
            <iconify-icon icon="solar:pen-new-square-linear" width="24" height="24" class="relative z-10 text-white" style="stroke-width: 1.5px;"></iconify-icon>
        </button>
        <button class="w-10 h-10 flex items-center justify-center rounded-xl text-[#888888] hover:text-white transition-colors sm:mt-4">
            <iconify-icon icon="solar:folder-with-files-linear" width="24" height="24" style="stroke-width: 1.5px;"></iconify-icon>
        </button>
        
        <!-- Mobile padding spacer -->
        <div class="w-px h-full sm:hidden"></div>
    </nav>

<main class="relative z-20 sm:ml-20 flex justify-center min-h-screen px-4 pb-24 sm:pb-12 pt-12 sm:pt-20">
        <div class="w-full max-w-[640px] flex flex-col items-center">
            
            <!-- Header -->
            <div class="flex flex-col items-center mb-10 w-full" id="header-section">
                <!-- App Logo -->
                <div class="w-12 h-12 rounded-full overflow-hidden mb-6 border border-white/10 flex-shrink-0 relative group">
                    <div class="absolute inset-0 bg-black/40 group-hover:bg-transparent transition-colors z-10"></div>
                    <img src="https://hoirqrkdgbmvpwutwuwj.supabase.co/storage/v1/object/public/assets/assets/fa51902b-c2a4-4c33-a96e-a8f1ef67edc6_800w.jpg" alt="App Logo" class="w-full h-full object-cover">
                </div>
                
                <!-- Masked Reveal Title -->
                <h1 id="hero-title" class="text-3xl sm:text-4xl font-medium tracking-tight text-white mb-3 text-center flex flex-wrap justify-center gap-x-2 leading-tight">
                    <div class="overflow-hidden inline-block"><span class="reveal-text inline-block transform translate-y-full">Generate</span></div>
                    <div class="overflow-hidden inline-block"><span class="reveal-text inline-block transform translate-y-full">better</span></div>
                    <div class="overflow-hidden inline-block"><span class="reveal-text inline-block transform translate-y-full">posts</span></div>
                    <div class="overflow-hidden inline-block"><span class="reveal-text inline-block transform translate-y-full">with</span></div>
                    <div class="overflow-hidden inline-block"><span class="reveal-text inline-block transform translate-y-full text-[#3B82F6]">AI</span></div>
                </h1>
                <p class="text-sm text-[#888888] text-center max-w-md opacity-0" id="hero-subtitle">Transform your scattered ideas into engaging social media content instantly.</p>
            </div>

            <!-- Mode Toggle -->
            <div class="flex p-1 bg-[#18181b]/50 backdrop-blur-md rounded-full border border-white/5 mb-8 relative w-full sm:w-auto">
                <div id="tab-indicator" class="absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] bg-white/10 rounded-full transition-transform duration-300 ease-out"></div>
                <button id="tab-idea" class="relative z-10 flex-1 sm:w-32 py-2 text-xs font-medium text-white transition-colors" onclick="switchTab('idea')">Write Idea</button>
                <button id="tab-youtube" class="relative z-10 flex-1 sm:w-32 py-2 text-xs font-medium text-[#888888] hover:text-white transition-colors" onclick="switchTab('youtube')">YouTube Link</button>
            </div>

            <!-- Input Section -->
            <div class="w-full w-full relative rounded-3xl p-[1px] mb-6 group transition-all duration-300">
                <!-- Gradient Border -->
                <div class="absolute inset-0 rounded-3xl bg-gradient-to-br from-white/10 via-white/5 to-transparent opacity-40 group-hover:opacity-80 transition-opacity duration-500 pointer-events-none"></div>
                
                <!-- Main Surface -->
                <div class="relative bg-[#18181b]/70 backdrop-blur-2xl rounded-[23px] w-full flex flex-col pt-4 overflow-hidden">
                    
                    <!-- Idea Input -->
                    <div id="input-idea" class="w-full px-4">
                        <textarea class="w-full bg-transparent text-white placeholder-[#888888] text-sm sm:text-base resize-none outline-none min-h-[140px]" placeholder="Write your idea or thoughts..."></textarea>
                    </div>

                    <!-- YouTube Input (Hidden initially) -->
                    <div id="input-youtube" class="w-full px-4 hidden h-[140px] flex items-start pt-2">
                        <div class="w-full relative flex items-center">
                            <iconify-icon icon="solar:link-linear" class="absolute left-3 text-[#888888]" width="20"></iconify-icon>
                            <input type="text" class="w-full bg-black/20 border border-white/5 rounded-xl py-3 pl-10 pr-4 text-sm text-white placeholder-[#888888] outline-none focus:border-white/20 transition-colors" placeholder="Paste YouTube link...">
                        </div>
                    </div>

                    <!-- Controls Panel -->
                    <div class="flex items-center justify-between px-4 py-3 bg-black/20 border-t border-white/5 gap-2 overflow-x-auto custom-scrollbar">
                        
                        <!-- Platform Selector -->
                        <div class="flex items-center gap-1 bg-[#18181b] rounded-full p-1 border border-white/5 flex-shrink-0">
                            <button class="w-7 h-7 flex items-center justify-center rounded-full bg-white/10 text-white transition-colors"><iconify-icon icon="solar:user-circle-linear" width="16"></iconify-icon></button>
                            <button class="w-7 h-7 flex items-center justify-center rounded-full text-[#888888] hover:text-white transition-colors"><iconify-icon icon="solar:letter-linear" width="16"></iconify-icon></button>
                            <button class="w-7 h-7 flex items-center justify-center rounded-full text-[#888888] hover:text-white transition-colors"><iconify-icon icon="solar:ghost-linear" width="16"></iconify-icon></button>
                        </div>

                        <div class="w-px h-4 bg-white/5 flex-shrink-0 mx-1"></div>

                        <!-- Tone Dropdown -->
                        <button class="flex items-center gap-2 px-3 py-1.5 rounded-full hover:bg-white/5 transition-colors text-xs text-[#888888] hover:text-white flex-shrink-0">
                            <span>Professional</span>
                            <iconify-icon icon="solar:alt-arrow-down-linear" width="14"></iconify-icon>
                        </button>

                        <div class="w-px h-4 bg-white/5 flex-shrink-0 mx-1"></div>

                        <!-- Length Slider (Custom visual) -->
                        <div class="flex items-center gap-2 px-2 flex-shrink-0 w-24 sm:w-32">
                            <span class="text-[10px] text-[#888888]">Short</span>
                            <div class="flex-1 h-1 bg-white/10 rounded-full relative cursor-pointer">
                                <div class="absolute left-0 top-0 bottom-0 w-1/2 bg-[#3B82F6] rounded-full"></div>
                                <div class="absolute left-1/2 top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 bg-white rounded-full shadow-[0_0_10px_rgba(255,255,255,0.5)]"></div>
                            </div>
                        </div>

                        <div class="w-px h-4 bg-white/5 flex-shrink-0 mx-1"></div>

                        <!-- Emoji Toggle -->
                        <button class="flex items-center gap-2 px-2 group flex-shrink-0" onclick="toggleEmoji(this)">
                            <iconify-icon icon="solar:emoji-funny-circle-linear" width="16" class="text-[#888888] group-hover:text-white transition-colors"></iconify-icon>
                            <div class="w-7 h-4 rounded-full bg-[#3B82F6] relative transition-colors" id="emoji-track">
                                <div class="absolute right-0.5 top-0.5 w-3 h-3 bg-white rounded-full transition-transform" id="emoji-thumb"></div>
                            </div>
                        </button>
                    </div>
                </div>
            </div>

            <!-- Generate Button Container -->
            <div class="w-full relative h-12 flex justify-center items-center mb-12">
                <!-- Primary Button -->
                <button id="generate-btn" class="absolute inset-0 w-full h-full bg-white text-black text-sm font-medium rounded-full flex items-center justify-center gap-2 hover:scale-[1.02] transition-transform duration-300 z-10" style="box-shadow: 0 0 24px rgba(255,255,255,0.15);">
                    <iconify-icon icon="solar:magic-stick-3-linear" width="18"></iconify-icon>
                    Generate Post
                </button>
                
                <!-- Loading State (Hidden) -->
                <div id="loading-state" class="absolute inset-0 w-full h-full bg-[#18181b]/80 backdrop-blur-md border border-white/10 rounded-full flex items-center justify-center gap-3 text-sm text-white opacity-0 pointer-events-none transition-opacity duration-300 z-0">
                    <iconify-icon icon="solar:spinner-linear" width="18" class="animate-spin text-[#3B82F6]"></iconify-icon>
                    Generating...
                </div>
            </div>

            <!-- Result Section (Hidden) -->
            <div id="result-section" class="w-full flex-col hidden opacity-0 translate-y-4 transition-all duration-500">
                <span class="text-[10px] uppercase tracking-widest text-[#888888] mb-3 ml-2 font-medium">Result</span>
                
                <!-- Result Card -->
                <div class="relative rounded-3xl p-[1px] mb-4">
                    <div class="absolute inset-0 rounded-3xl bg-gradient-to-b from-white/10 to-transparent opacity-30 pointer-events-none"></div>
                    <div class="relative bg-[#0a0a0a]/90 backdrop-blur-xl rounded-[23px] w-full p-5 sm:p-6 border border-white/5">
                        
                        <!-- Post Header -->
                        <div class="flex items-center gap-3 mb-4">
                            <img src="https://hoirqrkdgbmvpwutwuwj.supabase.co/storage/v1/object/public/assets/assets/2f563338-39fa-47ea-9761-658d4f3f84db_800w.jpg" alt="User Avatar" class="w-10 h-10 rounded-full object-cover grayscale opacity-90 border border-white/10">
                            <div class="flex flex-col">
                                <span class="text-sm font-medium text-white flex items-center gap-1">
                                    Alex Doe
                                    <iconify-icon icon="solar:verified-check-circle-linear" width="14" class="text-[#3B82F6]"></iconify-icon>
                                </span>
                                <span class="text-xs text-[#888888]">@alexdoe_</span>
                            </div>
                            <iconify-icon icon="solar:menu-dots-bold" width="16" class="text-[#888888] ml-auto"></iconify-icon>
                        </div>

                        <!-- Post Content -->
                        <div class="text-sm text-gray-200 leading-relaxed mb-4 whitespace-pre-wrap">Stuck on a complex problem? Let's break it down into simple steps. 

1. Define the core issue without jargon.
2. Identify the smallest solvable piece.
3. Fix that piece.
4. Repeat.

Clarity comes from action, not endless planning. Stop overthinking and start building. 🚀</div>

                        <!-- Optional Result Image / Abstract Element -->
                        <div class="w-full h-32 sm:h-48 rounded-xl overflow-hidden relative mb-4 border border-white/5 group">
                           <div class="absolute inset-0 bg-black/20 group-hover:bg-transparent transition-colors z-10"></div>
                           <img src="https://hoirqrkdgbmvpwutwuwj.supabase.co/storage/v1/object/public/assets/assets/724142aa-44a6-48d3-9cf3-761e00d05b78_1600w.jpg" alt="Abstract post image" class="w-full h-full object-cover">
                        </div>

                        <!-- Platform Footer Stats Mock -->
                        <div class="flex items-center gap-6 text-[#888888] text-xs">
                            <button class="flex items-center gap-1.5 hover:text-[#3B82F6] transition-colors"><iconify-icon icon="solar:chat-round-linear" width="16"></iconify-icon> 24</button>
                            <button class="flex items-center gap-1.5 hover:text-green-500 transition-colors"><iconify-icon icon="solar:round-transfer-horizontal-linear" width="16"></iconify-icon> 12</button>
                            <button class="flex items-center gap-1.5 hover:text-red-500 transition-colors"><iconify-icon icon="solar:heart-linear" width="16"></iconify-icon> 148</button>
                            <button class="flex items-center gap-1.5 hover:text-white transition-colors ml-auto"><iconify-icon icon="solar:chart-linear" width="16"></iconify-icon> 4.2k</button>
                        </div>
                    </div>
                </div>

                <!-- Action Buttons -->
                <div class="flex items-center gap-2 justify-end">
                    <button class="px-4 py-2 rounded-full bg-[#18181b] border border-white/5 text-xs text-[#888888] hover:text-white hover:bg-white/5 flex items-center gap-2 transition-all">
                        <iconify-icon icon="solar:refresh-linear" width="14"></iconify-icon>
                        Regenerate
                    </button>
                    <button class="px-4 py-2 rounded-full bg-[#18181b] border border-white/5 text-xs text-[#888888] hover:text-white hover:bg-white/5 flex items-center gap-2 transition-all">
                        <iconify-icon icon="solar:bookmark-linear" width="14"></iconify-icon>
                        Save
                    </button>
                    <button class="px-4 py-2 rounded-full bg-white/10 border border-white/10 text-xs text-white hover:bg-white/20 flex items-center gap-2 transition-all">
                        <iconify-icon icon="solar:copy-linear" width="14"></iconify-icon>
                        Copy
                    </button>
                </div>
            </div>

        </div>
    </main>

<style>
        /* Hide scrollbar for controls panel */
        .custom-scrollbar::-webkit-scrollbar {
            display: none;
        }
        .custom-scrollbar {
            -ms-overflow-style: none;
            scrollbar-width: none;
        }
    </style>

<script src="https://cdn.tailwindcss.com"></script>
<script src="https://code.iconify.design/iconify-icon/1.0.7/iconify-icon.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/gsap.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/ScrollTrigger.min.js"></script>
<script>
        tailwind.config = {
            theme: {
                extend: {
                    fontFamily: {
                        sans: ['Inter', 'sans-serif'],
                    },
                    colors: {
                        brand: {
                            base: '#030303',
                            blue: '#3B82F6',
                            surface: '#18181b',
                        }
                    }
                }
            }
        }
    </script>
<script>
        document.addEventListener('DOMContentLoaded', () => {
            
            // --- Background V-Shape Animation ---
            const bgContainer = document.getElementById('bg-v-bars');
            const numBars = window.innerWidth < 640 ? 15 : 31; // Fewer on mobile
            const bars = [];
            
            for (let i = 0; i < numBars; i++) {
                const bar = document.createElement('div');
                // Calculate distance from center (0 to 1)
                const dist = Math.abs(i - Math.floor(numBars/2)) / Math.floor(numBars/2);
                // V-shape height: center is lowest
                const baseHeight = 15 + (dist * 60); 
                
                bar.className = 'flex-1 origin-bottom rounded-t-full transition-transform duration-75';
                // Complex inline linear gradient requested in prompt
                bar.style.background = 'linear-gradient(to top, #020617 0%, #1e3a8a 22%, #ffffff 42%, #3b82f6 65%, transparent 95%)';
                bar.style.height = \`\${baseHeight}vh\`;
                
                bgContainer.appendChild(bar);
                bars.push({ el: bar, baseHeight: baseHeight, offset: i * 0.15 });
            }

            let time = 0;
            function animateBg() {
                time += 0.015;
                bars.forEach(b => {
                    // Sine wave breathing effect
                    const wave = Math.sin(time + b.offset) * 8; 
                    // Apply via scaleY for better performance than height
                    const scale = (b.baseHeight + wave) / b.baseHeight;
                    b.el.style.transform = \`scaleY(\${scale})\`;
                });
                requestAnimationFrame(animateBg);
            }
            animateBg();

            // --- GSAP ScrollTrigger Masked Reveal ---
            gsap.registerPlugin(ScrollTrigger);
            
            const tl = gsap.timeline({
                scrollTrigger: {
                    trigger: '#header-section',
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


            // --- UI Interactions ---
            window.switchTab = function(tab) {
                const indicator = document.getElementById('tab-indicator');
                const btnIdea = document.getElementById('tab-idea');
                const btnYoutube = document.getElementById('tab-youtube');
                const inputIdea = document.getElementById('input-idea');
                const inputYoutube = document.getElementById('input-youtube');

                if (tab === 'idea') {
                    indicator.style.transform = 'translateX(0)';
                    btnIdea.classList.replace('text-[#888888]', 'text-white');
                    btnYoutube.classList.replace('text-white', 'text-[#888888]');
                    inputIdea.classList.remove('hidden');
                    inputYoutube.classList.add('hidden');
                } else {
                    indicator.style.transform = 'translateX(100%)';
                    btnYoutube.classList.replace('text-[#888888]', 'text-white');
                    btnIdea.classList.replace('text-white', 'text-[#888888]');
                    inputYoutube.classList.remove('hidden');
                    inputIdea.classList.add('hidden');
                }
            }

            let emojiOn = true;
            window.toggleEmoji = function(btn) {
                emojiOn = !emojiOn;
                const track = document.getElementById('emoji-track');
                const thumb = document.getElementById('emoji-thumb');
                
                if (emojiOn) {
                    track.classList.replace('bg-white/10', 'bg-[#3B82F6]');
                    thumb.style.transform = 'translateX(0)';
                    thumb.classList.replace('bg-[#888888]', 'bg-white');
                } else {
                    track.classList.replace('bg-[#3B82F6]', 'bg-white/10');
                    thumb.style.transform = 'translateX(-12px)';
                    thumb.classList.replace('bg-white', 'bg-[#888888]');
                }
            }

            // Simulate Generation
            const generateBtn = document.getElementById('generate-btn');
            const loadingState = document.getElementById('loading-state');
            const resultSection = document.getElementById('result-section');

            generateBtn.addEventListener('click', () => {
                // Hide button, show loading
                generateBtn.style.opacity = '0';
                generateBtn.style.pointerEvents = 'none';
                
                loadingState.style.opacity = '1';
                loadingState.style.pointerEvents = 'auto';
                loadingState.style.zIndex = '20';

                // Simulate API delay
                setTimeout(() => {
                    loadingState.style.opacity = '0';
                    loadingState.style.pointerEvents = 'none';
                    
                    // Show result with animation
                    resultSection.classList.remove('hidden');
                    resultSection.classList.add('flex');
                    
                    // Slight delay to allow display:flex to apply before animating opacity/transform
                    requestAnimationFrame(() => {
                        resultSection.style.opacity = '1';
                        resultSection.style.transform = 'translateY(0)';
                    });

                }, 1800);
            });
        });
    </script>
</section>`;

    return <div dangerouslySetInnerHTML={{ __html: html }} />;
}
