import React, { useEffect, useRef } from 'react';

export default function BackgroundEffects() {
  const bgContainerRef = useRef(null);

  useEffect(() => {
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

    return () => {
        cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <>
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
    </>
  );
}
