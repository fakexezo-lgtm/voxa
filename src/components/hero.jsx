import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ArrowRightIcon, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import FaultyTerminal from './FaultyTerminal';

export function HeroSection({ isAuthenticated }) {
	return (
		<section className="mx-auto w-full max-w-5xl relative overflow-hidden min-h-screen flex flex-col justify-center">
            {/* Background Effect */}
            <div className="absolute inset-0 z-0 opacity-100">
                <FaultyTerminal
                    scale={1.5}
                    gridMul={[2, 1]}
                    digitSize={1.2}
                    timeScale={0.5}
                    pause={false}
                    scanlineIntensity={0.5}
                    glitchAmount={1}
                    flickerAmount={1}
                    noiseAmp={1}
                    chromaticAberration={0}
                    dither={0}
                    curvature={0.1}
                    tint="#5081f2"
                    mouseReact
                    mouseStrength={0.5}
                    pageLoadAnimation
                    brightness={0.6}
                />
            </div>

			{/* main content */}
			<div className="relative z-10 flex flex-col items-center justify-center gap-5 pt-32 pb-30 px-4 pointer-events-none">
				{/* X Content Faded Borders */}
				<div
					aria-hidden="true"
					className="absolute inset-0 -z-1 size-full overflow-hidden pointer-events-none"
				>
					<div className="absolute inset-y-0 left-4 w-px bg-gradient-to-b from-transparent via-white/10 to-white/10 md:left-8" />
					<div className="absolute inset-y-0 right-4 w-px bg-gradient-to-b from-transparent via-white/10 to-white/10 md:right-8" />
					<div className="absolute inset-y-0 left-8 w-px bg-gradient-to-b from-transparent via-white/5 to-white/5 md:left-12" />
					<div className="absolute inset-y-0 right-8 w-px bg-gradient-to-b from-transparent via-white/5 to-white/5 md:right-12" />
				</div>

				<div
					className={cn(
						"group mx-auto flex w-fit items-center gap-3 rounded-full border border-white/10 bg-white/5 px-3 py-1 shadow-2xl backdrop-blur-md",
						"fade-in slide-in-from-bottom-10 animate-in fill-mode-backwards transition-all delay-500 duration-500 ease-out"
					)}
				>
					<Sparkles className="size-3 text-[#3B82F6]" />
					<span className="text-[11px] font-medium uppercase tracking-wider text-white/60">YouTube to Post is Live</span>
					<span className="block h-4 border-l border-white/10" />

					<ArrowRightIcon className="size-3 text-white/40 duration-150 ease-out group-hover:translate-x-1" />
				</div>

				<h1
					className={cn(
						"fade-in slide-in-from-bottom-10 animate-in text-balance fill-mode-backwards text-center text-5xl font-bold tracking-tight text-white delay-100 duration-500 ease-out md:text-6xl lg:text-7xl"
					)}
				>
					Turn ideas into posts. <br />
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-white/80 to-[#3B82F6]">In seconds.</span>
				</h1>

				<p className="fade-in slide-in-from-bottom-10 mx-auto max-w-2xl animate-in fill-mode-backwards text-center text-base text-white/50 tracking-wide font-light leading-relaxed delay-200 duration-500 ease-out sm:text-lg">
					Write better content for LinkedIn, X, and Reddit using AI &mdash; <br className="hidden md:block" /> 
                    starting from just an idea or a YouTube link.
				</p>

				<div className="fade-in slide-in-from-bottom-10 flex animate-in flex-row flex-wrap items-center justify-center gap-4 fill-mode-backwards pt-4 delay-300 duration-500 ease-out pointer-events-auto">
					{isAuthenticated ? (
                        <Button asChild className="rounded-full px-8 h-12 bg-white text-black hover:bg-white/90 pointer-events-auto" size="lg">
                            <Link to="/app/generate">
                                Go to App <ArrowRightIcon className="ml-2 size-4" />
                            </Link>
                        </Button>
                    ) : (
                        <>
                            <Button asChild variant="secondary" className="rounded-full px-8 h-12 border-white/10 bg-white/5 hover:bg-white/10 text-white pointer-events-auto" size="lg">
                                <Link to="/login">Log in</Link>
                            </Button>
                            <Button asChild className="rounded-full px-8 h-12 bg-white text-black hover:bg-white/90 shadow-[0_0_20px_rgba(255,255,255,0.1)] pointer-events-auto" size="lg">
                                <Link to="/signup">
                                    Get Early Access <ArrowRightIcon className="ml-2 size-4" />
                                </Link>
                            </Button>
                        </>
                    )}
				</div>
			</div>
		</section>
	);
}
