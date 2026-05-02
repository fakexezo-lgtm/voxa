"use client";
import { motion } from "framer-motion";
import { User as UserIcon, Waves as WavesIcon, MessageSquareQuote as MessageSquareQuoteIcon } from "lucide-react";

export default function BrandVoicePulse() {
    return (
        <div className="relative h-full w-full flex flex-col items-center justify-center p-8 overflow-hidden">
            {/* Pulsing Core */}
            <div className="relative mb-8">
                <div className="absolute inset-0 bg-blue-500/20 blur-3xl animate-pulse rounded-full"></div>
                <img src="/logo.png" alt="Brand Logo" className="size-24 relative z-10" />
                
                {/* Orbital Elements */}
                {[0, 120, 240].map((angle, i) => (
                    <motion.div
                        key={i}
                        className="absolute top-1/2 left-1/2 size-12 -ml-6 -mt-6"
                        animate={{
                            rotate: angle + 360,
                        }}
                        transition={{
                            duration: 10,
                            repeat: Infinity,
                            ease: "linear"
                        }}
                    >
                        <motion.div
                            className="bg-white/5 border border-white/10 size-10 rounded-xl flex items-center justify-center backdrop-blur-md"
                            animate={{ rotate: -(angle + 360) }}
                            transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                        >
                            {i === 0 && <UserIcon size={18} className="text-blue-400" />}
                            {i === 1 && <WavesIcon size={18} className="text-purple-400" />}
                            {i === 2 && <MessageSquareQuoteIcon size={18} className="text-cyan-400" />}
                        </motion.div>
                    </motion.div>
                ))}
            </div>

            {/* Analysis Waveform */}
            <div className="flex items-end gap-1 h-12 w-full max-w-[200px]">
                {Array.from({ length: 24 }).map((_, i) => (
                    <motion.div
                        key={i}
                        className="flex-1 bg-gradient-to-t from-blue-500 to-cyan-400 rounded-full"
                        animate={{
                            height: [10, 40, 15, 30, 10].map(h => `${h}px`),
                        }}
                        transition={{
                            duration: 1.5,
                            repeat: Infinity,
                            delay: i * 0.05,
                            ease: "easeInOut"
                        }}
                    />
                ))}
            </div>
            <div className="mt-4 text-[10px] text-blue-400/60 uppercase tracking-[0.2em] font-medium">
                Cloning Brand Voice...
            </div>
        </div>
    );
}
