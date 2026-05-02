import React from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

const NestedCTA = ({ text, to, isPrimary = true, className = "" }) => {
    if (isPrimary) {
        return (
            <Link to={to} className={cn("group flex items-center gap-4 bg-white text-black rounded-full pl-6 pr-2 py-2 hover:scale-[0.98] transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]", className)}>
                <span className="font-medium text-sm tracking-tight">{text}</span>
                <div className="w-8 h-8 rounded-full bg-black flex items-center justify-center group-hover:translate-x-1 group-hover:-translate-y-[1px] group-hover:scale-105 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]">
                    <iconify-icon icon="solar:arrow-right-up-linear" className="text-white"></iconify-icon>
                </div>
            </Link>
        );
    }
    return (
        <Link to={to} className={cn("group flex items-center gap-4 bg-white/5 border border-white/10 text-white rounded-full pl-6 pr-2 py-2 hover:bg-white/10 hover:scale-[0.98] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]", className)}>
            <span className="font-medium text-sm tracking-tight">{text}</span>
            <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center group-hover:translate-x-1 group-hover:-translate-y-[1px] group-hover:scale-105 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]">
                <iconify-icon icon="solar:arrow-right-up-linear" className="text-white"></iconify-icon>
            </div>
        </Link>
    );
};

export default NestedCTA;
