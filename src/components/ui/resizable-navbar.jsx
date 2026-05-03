import React, { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import gsap from "gsap";

export const Navbar = ({ children, className }) => {
  return (
    <div className={cn("fixed top-0 left-0 w-full z-50 transition-all duration-500", className)}>
      <header className="w-full">
        {children}
      </header>
    </div>
  );
};

export const NavBody = ({ children, className }) => {
  const [isSticky, setIsSticky] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => {
      setIsSticky(window.scrollY >= 50);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="max-w-7xl mx-auto w-full px-4 py-4 sm:px-6">
      <nav
        ref={containerRef}
        className={cn(
          "w-full flex items-center h-[60px] justify-between gap-4 transition-all duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] mx-auto relative",
          isSticky
            ? "max-w-[950px] bg-white/[0.03] backdrop-blur-xl border border-white/10 shadow-2xl rounded-full px-3"
            : "max-w-full bg-transparent border-transparent px-2",
          className
        )}
      >
        {children}
      </nav>
    </div>
  );
};

export const NavItems = ({ items, className }) => {
  return (
    <div className={cn("hidden lg:flex items-center gap-1", className)}>
      {items.map((item, idx) => (
        <a
          key={idx}
          href={item.link}
          className="px-4 py-2 text-sm font-medium rounded-full text-white/60 hover:text-white hover:bg-white/5 transition"
        >
          {item.name}
        </a>
      ))}
    </div>
  );
};

export const NavbarLogo = ({ children }) => {
  return children;
};

export const NavbarButton = ({ children, variant, className, ...props }) => {
  return (
    <button
      className={cn(
        "px-4 py-2 rounded-full text-sm font-medium transition",
        variant === "primary" ? "bg-white text-black hover:bg-white/90" : "bg-white/5 text-white hover:bg-white/10",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
};

export const MobileNav = ({ children }) => {
  return <div className="lg:hidden flex items-center">{children}</div>;
};

export const MobileNavHeader = ({ children }) => {
  return <div className="w-full flex items-center justify-between">{children}</div>;
};

export const MobileNavToggle = ({ isOpen, onClick }) => {
  return (
    <button onClick={onClick} className="p-2 text-white">
      {isOpen ? "Close" : "Menu"}
    </button>
  );
};

export const MobileNavMenu = ({ isOpen, onClose, children }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[60] bg-black/90 backdrop-blur-xl p-6 flex flex-col gap-6">
      <div className="flex justify-end">
        <button onClick={onClose} className="text-white">Close</button>
      </div>
      {children}
    </div>
  );
};
