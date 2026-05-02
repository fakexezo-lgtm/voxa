import React from 'react';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

const LoadingButton = ({ 
    children, 
    isLoading, 
    disabled, 
    className, 
    type = "submit", 
    onClick,
    variant = "primary"
}) => {
    const variants = {
        primary: "bg-white text-black hover:bg-white/90 disabled:opacity-50",
        secondary: "bg-[#18181b] border border-white/10 text-white hover:bg-white/5 disabled:opacity-50",
    };

    return (
        <button
            type={type}
            disabled={isLoading || disabled}
            onClick={onClick}
            className={cn(
                "w-full rounded-full py-3 text-sm font-medium transition-all duration-200 flex items-center justify-center gap-2",
                variants[variant],
                className
            )}
        >
            {isLoading ? (
                <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Please wait...</span>
                </>
            ) : (
                children
            )}
        </button>
    );
};

export default LoadingButton;
