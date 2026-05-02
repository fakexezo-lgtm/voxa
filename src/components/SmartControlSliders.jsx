"use client";
import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";

const TONES = ["Professional", "Humorous", "Creative", "Urgent", "Informative"];

export default function SmartControlSliders() {
  const [toneIndex, setToneIndex] = useState(0);
  const [length, setLength] = useState(65);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      // Simulate length adjustment
      setLength(prev => {
        const delta = (Math.random() - 0.5) * 10;
        return Math.min(Math.max(prev + delta, 30), 90);
      });
      
      // Cycle through tones if dropdown is closed
      if (!isDropdownOpen) {
        setToneIndex(prev => (prev + 1) % TONES.length);
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [isDropdownOpen]);

  return (
    <div className="flex flex-col gap-10 w-full max-w-md p-6">
      {/* Tone Dropdown Simulation */}
      <div className="flex flex-col gap-3 group">
        <span className="text-[10px] uppercase tracking-[0.2em] font-semibold text-white/40 px-1">
          Select Tone
        </span>
        <div className="relative">
          <div className="w-full h-12 bg-white/5 border border-white/10 rounded-xl px-4 flex items-center justify-between group-hover:border-blue-500/50 transition-all cursor-default overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.span 
                key={toneIndex}
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -10, opacity: 0 }}
                className="text-sm font-medium text-white"
              >
                {TONES[toneIndex]}
              </motion.span>
            </AnimatePresence>
            <ChevronDown size={16} className="text-white/30 group-hover:text-blue-500 transition-colors" />
            
            {/* Shimmer on dropdown */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-blue-500/[0.03] to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
          </div>
        </div>
      </div>

      {/* Length Slider */}
      <div className="flex flex-col gap-3 group">
        <div className="flex justify-between items-center px-1">
          <span className="text-[10px] uppercase tracking-[0.2em] font-semibold text-white/40 group-hover:text-blue-400 transition-colors">
            Content Length
          </span>
          <span className="text-[10px] font-mono text-blue-500/80">
            {Math.round(length)}%
          </span>
        </div>
        
        <div className="h-1.5 w-full bg-white/5 rounded-full relative">
          <div className="absolute inset-0 bg-white/5 rounded-full overflow-hidden">
             <div className="w-full h-full opacity-20 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-[shimmer_3s_infinite]" />
          </div>
          
          <motion.div 
            className="absolute inset-y-0 left-0 rounded-full shadow-[0_0_15px_rgba(59,130,246,0.3)] bg-blue-500"
            animate={{ width: `${length}%` }}
            transition={{ duration: 1.5, ease: [0.32, 0.72, 0, 1] }}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent" />
          </motion.div>
          
          <motion.div 
            className="absolute top-1/2 -translate-y-1/2 size-4 rounded-full bg-white border-2 border-blue-600 shadow-[0_0_20px_rgba(59,130,246,0.5)] z-10"
            animate={{ left: `${length}%` }}
            transition={{ duration: 1.5, ease: [0.32, 0.72, 0, 1] }}
            style={{ x: "-50%" }}
          >
            <div className="absolute inset-1 rounded-full bg-blue-500/20 animate-pulse" />
          </motion.div>
        </div>
      </div>

      {/* Extra Detail: AI Decision Status */}
      <div className="flex items-center gap-3 px-1">
        <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
        <span className="text-[9px] uppercase tracking-widest text-white/30 font-medium">
          Parameters Optimized for High Engagement
        </span>
      </div>
    </div>
  );
}
