"use client";
import { BarChart3, Check, CirclePlay, Diamond, FormInput, LayoutGrid, Route } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";

const DATA = [
  { id: "1", title: "YouTube transcript analysis", icon: Route },
  { id: "2", title: "LinkedIn viral hooks", icon: CirclePlay },
  { id: "3", title: "X thread generation", icon: Diamond },
  { id: "4", title: "Reddit community tone", icon: FormInput },
  { id: "5", title: "SEO keyword optimization", icon: BarChart3 },
  { id: "6", title: "Multi-platform formatting", icon: LayoutGrid },
  { id: "7", title: "Engagement analytics", icon: BarChart3 },
];

export default function ReminderCarousel() {
  const [visible, setVisible] = useState(DATA.slice(0, 3));
  const [pointer, setPointer] = useState(2);

  useEffect(() => {
    const interval = setInterval(() => {
      setVisible((prev) => {
        const nextIndex = (pointer + 1) % DATA.length;
        setPointer(nextIndex);
        return [...prev.slice(1), DATA[nextIndex]];
      });
    }, 2500); // Slightly slower for readability

    return () => clearInterval(interval);
  }, [pointer]);

  return (
    <div className="relative flex flex-col items-center h-60 w-full overflow-hidden p-4">
      <AnimatePresence initial={false}>
        {visible.map((item, i) => (
          <motion.div
            key={item.id}
            initial={{ y: 215, opacity: 0, scale: 0.8 }}
            animate={{
              y: i * 75,
              scale: i === 1 ? 1.05 : 0.9,
              opacity: i === 1 ? 1 : 0.3,
              filter: i === 1 ? "blur(0px)" : "blur(1px)",
              zIndex: i === 1 ? 20 : 10,
            }}
            exit={{ y: -100, opacity: 0, scale: 0.8, filter: "blur(4px)" }}
            transition={{ duration: 0.8, ease: [0.32, 0.72, 0, 1] }}
            className={`absolute flex items-center justify-between w-[90%] px-5 py-4 rounded-2xl border transition-colors duration-500 ${
              i === 1 
                ? "bg-white/10 border-white/20 shadow-[0_8px_32px_rgba(59,130,246,0.15)] backdrop-blur-md" 
                : "bg-white/5 border-white/5 opacity-40"
            }`}
          >
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-4">
                <div className={`p-2 rounded-lg ${i === 1 ? "bg-blue-500/20 text-blue-400" : "bg-white/5 text-white/40"}`}>
                  <item.icon size={18} />
                </div>
                <span className={`text-sm font-medium tracking-tight ${i === 1 ? "text-white" : "text-white/40"}`}>
                  {item.title}
                </span>
              </div>
              <div className={`size-6 rounded-full flex items-center justify-center transition-all duration-500 ${
                i === 1 ? "bg-green-500/20 scale-110" : "bg-white/5 scale-90"
              }`}>
                <Check size={14} className={i === 1 ? "text-green-400" : "text-white/20"} />
              </div>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
      
      {/* Ambient background glow */}
      <div className="absolute inset-0 bg-gradient-to-b from-blue-500/5 via-transparent to-transparent pointer-events-none" />
    </div>
  );
}
