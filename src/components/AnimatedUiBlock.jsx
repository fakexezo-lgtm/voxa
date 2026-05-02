"use client";
import { motion } from "framer-motion";

export default function AnimatedUiBlock() {
    return (
        <div className="min-h-[216px] flex items-center justify-center relative scale-110">
            {/* Pulsing Core with Penvox Logo */}
            <span className="flex items-center justify-center relative z-20">
                <div className="absolute inset-0 bg-blue-500/20 blur-2xl animate-pulse rounded-full"></div>
                <img alt="Penvox logo" src="/logo.png" width={110} height={110} className="object-contain relative z-10" />
            </span>

            {/* AI Pipeline Info Block */}
            <motion.div
                className="absolute start-[70%] top-[-10%] z-10"
                animate={{
                    y: [-10, 10, -10],
                    rotate: [0, 5, -5, 0]
                }}
                transition={{
                    duration: 6,
                    repeat: Infinity,
                    ease: "easeInOut"
                }}
            >
                <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md p-4 shadow-xl">
                    <div className="bg-[#3B82F6]/20 px-2 py-1 rounded-md mb-2">
                        <span className="text-[10px] font-bold text-[#3B82F6] uppercase tracking-wider">AI Analysis</span>
                    </div>
                    <div className="h-1 w-20 bg-white/10 rounded-full overflow-hidden">
                        <motion.div 
                            animate={{ x: [-80, 80] }}
                            transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                            className="h-full w-full bg-blue-500"
                        ></motion.div>
                    </div>
                </div>
            </motion.div>

            {/* Platform Nodes */}
            {/* YouTube Node */}
            <motion.div
                className="absolute start-[5%] top-[15%] z-10"
                animate={{
                    y: [10, -10, 10],
                    scale: [1, 1.1, 1]
                }}
                transition={{
                    duration: 5,
                    repeat: Infinity,
                    ease: "easeInOut"
                }}
            >
                <div className="rounded-full border border-white/10 bg-white/5 backdrop-blur-md p-3 shadow-lg group">
                    <div className="size-8 bg-red-600/20 rounded-full flex items-center justify-center border border-red-600/30 group-hover:bg-red-600/40 transition-colors">
                        <span className="text-[10px] font-bold text-red-500">YT</span>
                    </div>
                </div>
            </motion.div>

            {/* LinkedIn Node */}
            <motion.div
                className="absolute start-[10%] top-[65%] z-10"
                animate={{
                    x: [-10, 10, -10],
                    opacity: [0.7, 1, 0.7]
                }}
                transition={{
                    duration: 4,
                    repeat: Infinity,
                    ease: "easeInOut"
                }}
            >
                <div className="rounded-full border border-white/10 bg-white/5 backdrop-blur-md p-3 shadow-lg group">
                    <div className="size-8 bg-blue-600/20 rounded-full flex items-center justify-center border border-blue-600/30 group-hover:bg-blue-600/40 transition-colors">
                        <span className="text-[10px] font-bold text-blue-400">in</span>
                    </div>
                </div>
            </motion.div>

            {/* X Node */}
            <motion.div
                className="absolute start-[80%] top-[60%] z-10"
                animate={{
                    scale: [0.9, 1.1, 0.9],
                    rotate: [0, 360]
                }}
                transition={{
                    scale: { duration: 3, repeat: Infinity },
                    rotate: { duration: 20, repeat: Infinity, ease: "linear" }
                }}
            >
                <div className="rounded-full border border-white/10 bg-white/5 backdrop-blur-md p-3 shadow-lg group">
                    <div className="size-8 bg-white/5 rounded-full flex items-center justify-center border border-white/10 group-hover:bg-white/20 transition-colors">
                        <span className="text-[10px] font-bold text-white">X</span>
                    </div>
                </div>
            </motion.div>

            {/* Orbiting Particles */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-20">
                <motion.circle
                    cx="50%"
                    cy="50%"
                    r="90"
                    fill="none"
                    stroke="white"
                    strokeWidth="1"
                    strokeDasharray="4 8"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
                />
            </svg>
        </div>
    );
}
