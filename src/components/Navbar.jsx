import { cn } from "@/lib/utils";
import { ArrowUpRight, TextAlignJustify } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Navbar as ResizableNavbar, NavBody } from "@/components/ui/resizable-navbar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import NestedCTA from "@/components/ui/nested-cta";
import { useAuth } from "@/context/AuthContext";

// Simple Logo Component to replace the missing asset
const Logo = () => (
  <div className="flex items-center gap-3">
    <div className="w-10 h-10 rounded-full overflow-hidden">
      <img src="/logo.png" alt="Penvox" className="w-full h-full object-cover" />
    </div>
    <span className="font-bold text-base tracking-tight text-white">Penvox</span>
  </div>
);

// Center navigation links
export const navigationData = [
  { title: "How it works", href: "#how-it-works" },
  { title: "Features", href: "#features" },
  { title: "Pricing", href: "#pricing" },
];

const CollaborateButton = ({ className, isAuthenticated }) => (
  <Link
    to={isAuthenticated ? "/app/generate" : "/signup"}
    className={cn(
      "relative inline-flex items-center text-sm font-medium rounded-full h-10 ps-4 pe-12 group transition-all duration-500 hover:ps-12 hover:pe-4 w-fit overflow-hidden bg-white text-black hover:bg-white/90",
      className
    )}
  >
    <span className="relative z-10 transition-all duration-500">
      {isAuthenticated ? "Get Started" : "Get Early Access"}
    </span>
    <div className="absolute right-1 top-1 w-8 h-8 bg-black text-white rounded-full flex items-center justify-center transition-all duration-500 group-hover:right-[calc(100%-36px)] group-hover:rotate-45">
      <ArrowUpRight size={16} />
    </div>
  </Link>
);

const Navbar = () => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [isSticky, setIsSticky] = useState(false);

  const handleScroll = useCallback(() => {
    setIsSticky(window.scrollY >= 50);
  }, []);

  const handleResize = useCallback(() => {
    if (window.innerWidth >= 768) setIsOpen(false);
  }, []);

  useEffect(() => {
    window.addEventListener("scroll", handleScroll);
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
    };
  }, [handleScroll, handleResize]);

  return (
    <ResizableNavbar>
      <NavBody className="grid grid-cols-2 xl:grid-cols-[1fr_auto_1fr] items-center w-full px-4 md:px-6 gap-4">
        {/* Logo - Left */}
        <div className="flex justify-start">
          <Link 
            to="/" 
            className="flex items-center min-w-0"
            onClick={(e) => {
              if (location.pathname === "/") {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: "smooth" });
              }
            }}
          >
            <Logo />
          </Link>
        </div>

        {/* Desktop Links - Center */}
        <div className="hidden xl:flex justify-center">
          <div className={cn(
            "flex items-center gap-1 transition-all duration-500 p-1 rounded-full",
            isSticky ? "bg-transparent border-none" : "bg-white/5 backdrop-blur-lg border border-white/10 shadow-lg"
          )}>
            {navigationData.map((navItem) => (
              <a
                key={navItem.title}
                href={navItem.href}
                className="px-4 py-2 text-sm font-medium rounded-full text-white hover:bg-white/5 transition whitespace-nowrap"
              >
                {navItem.title}
              </a>
            ))}
          </div>
        </div>

        {/* Action Buttons - Right */}
        <div className="flex justify-end items-center gap-3">
          <div className="hidden xl:flex items-center gap-3">
            {!isAuthenticated && (
              <Link 
                to="/login"
                className="px-5 py-2 text-sm font-medium text-white bg-[#3B82F6] hover:bg-[#2563EB] rounded-full transition-all shadow-[0_0_20px_rgba(59,130,246,0.3)] whitespace-nowrap"
              >
                Login
              </Link>
            )}
            <CollaborateButton isAuthenticated={isAuthenticated} className="flex-shrink-0" />
          </div>

          {/* Mobile Nav Toggle */}
          <div className="xl:hidden flex-shrink-0 ml-2">
            <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
              <DropdownMenuTrigger className="rounded-full bg-white/5 border border-white/10 p-2 outline-none flex items-center justify-center cursor-pointer transition-colors hover:bg-white/10">
                <TextAlignJustify size={20} className="text-white" />
                <span className="sr-only">Menu</span>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                className="w-56 mt-2 bg-black/90 border border-white/10 backdrop-blur-xl text-white"
              >
                {navigationData.map((item) => (
                  <DropdownMenuItem key={item.title} className="focus:bg-white/10 focus:text-white">
                    <a href={item.href} className="w-full cursor-pointer text-sm font-medium">{item.title}</a>
                  </DropdownMenuItem>
                ))}
                {!isAuthenticated && (
                  <DropdownMenuItem className="focus:bg-white/10 focus:text-white">
                    <Link to="/login" className="w-full cursor-pointer text-sm font-medium">Login</Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem className="focus:bg-[#3B82F6] focus:text-white mt-1">
                  <Link to={isAuthenticated ? "/app/generate" : "/signup"} className="w-full cursor-pointer text-sm font-medium">
                    {isAuthenticated ? "Get Started" : "Get Early Access"}
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </NavBody>
    </ResizableNavbar>
  );
};

export default Navbar;
