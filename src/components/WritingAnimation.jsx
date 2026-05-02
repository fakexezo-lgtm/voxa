"use client";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";
import { Sparkles, Send, Check } from "lucide-react";

const STEPS = [
  { type: 'input', text: 'Generate a LinkedIn post about AI scaling...' },
  { type: 'processing', text: 'Analyzing niche & audience...' },
  { type: 'output', lines: [
    '🚀 AI isn\'t just a tool, it\'s a multiplier.',
    '',
    'Most founders think scaling means hiring more.',
    'Smart founders know it means automating more.',
    '',
    'Here is how we do it at Penvox...',
    '#AI #SaaS #Automation'
  ]}
];

export default function WritingAnimation() {
  const [currentStep, setCurrentStep] = useState(0);
  const [displayedLines, setDisplayedLines] = useState([]);
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    if (currentStep === 2) {
      setIsTyping(true);
      let lineIndex = 0;
      const interval = setInterval(() => {
        if (lineIndex < STEPS[2].lines.length) {
          const newLine = STEPS[2].lines[lineIndex];
          if (newLine !== undefined) {
            setDisplayedLines(prev => [...prev, newLine]);
          }
          lineIndex++;
        } else {
          setIsTyping(false);
          clearInterval(interval);
          setTimeout(() => {
            setCurrentStep(0);
            setDisplayedLines([]);
          }, 4000);
        }
      }, 600);
      return () => clearInterval(interval);
    } else {
      const timer = setTimeout(() => {
        setCurrentStep(prev => prev + 1);
      }, currentStep === 0 ? 2000 : 1500);
      return () => clearTimeout(timer);
    }
  }, [currentStep]);

  return (
    <div className="w-full h-full p-6 flex flex-col gap-4 bg-black/40 backdrop-blur-sm">
      {/* Input Field */}
      <motion.div 
        className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center gap-3"
        animate={{ opacity: currentStep >= 0 ? 1 : 0.5 }}
      >
        <div className="size-8 rounded-full bg-blue-500/20 flex items-center justify-center">
          <Send size={14} className="text-blue-400" />
        </div>
        <div className="flex-1 text-xs text-white/40 truncate">
          {currentStep === 0 ? (
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
            >
              {STEPS[0].text}
            </motion.span>
          ) : STEPS[0].text}
        </div>
      </motion.div>

      {/* Processing Status */}
      <AnimatePresence>
        {currentStep === 1 && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex items-center gap-2 text-[10px] text-blue-400 font-medium uppercase tracking-widest"
          >
            <Sparkles size={12} className="animate-pulse" />
            {STEPS[1].text}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Output Area */}
      <div className="flex-1 rounded-2xl border border-white/10 bg-white/5 p-4 flex flex-col gap-2 overflow-hidden relative">
        <div className="absolute top-3 right-3">
          {isTyping ? (
             <div className="size-2 bg-blue-500 rounded-full animate-ping" />
          ) : currentStep === 2 && displayedLines.length === STEPS[2].lines.length && (
            <div className="size-5 rounded-full bg-green-500/20 flex items-center justify-center border border-green-500/30">
                <Check size={10} className="text-green-500" />
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          {displayedLines.map((line, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -5 }}
              animate={{ opacity: 1, x: 0 }}
              className={`text-[11px] leading-relaxed ${(line && line.startsWith('#')) ? 'text-blue-400' : 'text-white/80'}`}
            >
              {line || '\u00A0'}
            </motion.div>
          ))}
          {isTyping && (
            <motion.div 
              animate={{ opacity: [0, 1, 0] }}
              transition={{ repeat: Infinity, duration: 0.8 }}
              className="w-1.5 h-4 bg-blue-500 inline-block align-middle"
            />
          )}
        </div>

        {/* Decorative elements */}
        <div className="absolute bottom-0 inset-x-0 h-12 bg-gradient-to-t from-black/20 to-transparent" />
      </div>
    </div>
  );
}
