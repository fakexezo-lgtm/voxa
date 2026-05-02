"use client";
import { motion } from "framer-motion";
import { Play as PlayIcon, FileText as FileTextIcon, Sparkles, ArrowRight as ArrowRightIcon } from "lucide-react";

export default function YouTubePostTransform() {
    return (
        <div className="relative h-full w-full flex items-center justify-center p-8 overflow-hidden bg-blue-500/5">
            <div className="flex items-center gap-12 relative z-10">
                {/* YouTube Source */}
                <motion.div
                    initial={{ x: -50, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ duration: 0.8 }}
                    className="relative"
                >
                    <div className="size-20 rounded-2xl bg-red-600/20 border border-red-600/30 flex items-center justify-center backdrop-blur-xl shadow-[0_0_30px_rgba(220,38,38,0.2)]">
                        <PlayIcon size={40} className="text-red-500 fill-red-500/20" />
                    </div>
                    <motion.div
                        animate={{ opacity: [0, 1, 0], scale: [0.8, 1.2, 0.8] }}
                        transition={{ duration: 2, repeat: Infinity }}
                        className="absolute -inset-2 bg-red-600/10 blur-xl -z-10 rounded-full"
                    />
                </motion.div>

                {/* Processing Arrow */}
                <div className="relative">
                    <ArrowRightIcon className="text-white/20 size-8" />
                    <motion.div
                        animate={{ x: [-20, 40], opacity: [0, 1, 0] }}
                        transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                        className="absolute top-1/2 -translate-y-1/2 left-0"
                    >
                        <Sparkles className="text-blue-400 size-6" />
                    </motion.div>
                </div>

                {/* Generated Post */}
                <motion.div
                    initial={{ x: 50, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ duration: 0.8, delay: 0.2 }}
                    className="relative"
                >
                    <div className="size-20 rounded-2xl bg-blue-600/20 border border-blue-600/30 flex items-center justify-center backdrop-blur-xl shadow-[0_0_30px_rgba(37,99,235,0.2)]">
                        <FileTextIcon size={40} className="text-blue-400" />
                    </div>
                    <motion.div
                        animate={{ opacity: [0, 1, 0], scale: [0.8, 1.2, 0.8] }}
                        transition={{ duration: 2, repeat: Infinity, delay: 1 }}
                        className="absolute -inset-2 bg-blue-600/10 blur-xl -z-10 rounded-full"
                    />
                </motion.div>
            </div>

            {/* Scanning Beam */}
            <motion.div
                animate={{ y: [-100, 100] }}
                transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-blue-500/50 to-transparent z-20 blur-sm"
            />
            
            {/* Background Particles */}
            {Array.from({ length: 15 }).map((_, i) => (
                <motion.div
                    key={i}
                    className="absolute size-1 bg-blue-400/30 rounded-full"
                    animate={{
                        y: [0, -200],
                        opacity: [0, 1, 0],
                        scale: [0, 1.5, 0]
                    }}
                    transition={{
                        duration: Math.random() * 3 + 2,
                        repeat: Infinity,
                        delay: Math.random() * 2,
                        ease: "easeOut"
                    }}
                    style={{
                        left: `${Math.random() * 100}%`,
                        bottom: "-20px"
                    }}
                />
            ))}
        </div>
    );
}
