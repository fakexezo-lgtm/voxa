"use client";
import React, { useMemo, useEffect, useState, useRef } from "react";
import { motion, useAnimation } from "framer-motion";
import { cn } from "@/lib/utils";

export const SparklesCore = (props) => {
  const {
    id,
    className,
    background,
    minSize,
    maxSize,
    particleDensity,
    particleColor,
    particleSpeed,
    fullScreen = false,
  } = props;
  const [start, setStart] = useState(false);
  const canvasRef = useRef(null);
  const particlesRef = useRef([]);
  const animationFrameRef = useRef(null);

  useEffect(() => {
    if (canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        let w = canvas.width = canvas.offsetWidth;
        let h = canvas.height = canvas.offsetHeight;

        const createParticles = () => {
          const density = particleDensity || 100;
          particlesRef.current = [];
          for (let i = 0; i < density; i++) {
            particlesRef.current.push({
              x: Math.random() * w,
              y: Math.random() * h,
              size: Math.random() * ((maxSize || 1) - (minSize || 0.4)) + (minSize || 0.4),
              speed: (particleSpeed || 0.5) * (Math.random() * 0.5 + 0.5),
              opacity: Math.random(),
              fade: Math.random() * 0.02 + 0.01,
            });
          }
        };

        const drawParticles = () => {
          ctx.clearRect(0, 0, w, h);
          ctx.fillStyle = particleColor || "#FFFFFF";
          
          particlesRef.current.forEach((p) => {
            ctx.globalAlpha = p.opacity;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();

            p.y -= p.speed;
            p.opacity += p.fade;
            if (p.opacity > 1 || p.opacity < 0) p.fade = -p.fade;
            
            if (p.y < 0) {
                p.y = h;
                p.x = Math.random() * w;
            }
          });
          animationFrameRef.current = requestAnimationFrame(drawParticles);
        };

        createParticles();
        drawParticles();

        const handleResize = () => {
          w = canvas.width = canvas.offsetWidth;
          h = canvas.height = canvas.offsetHeight;
          createParticles();
        };
        window.addEventListener("resize", handleResize);
        return () => {
            window.removeEventListener("resize", handleResize);
            cancelAnimationFrame(animationFrameRef.current);
        };
      }
    }
  }, [canvasRef, particleDensity, particleColor, maxSize, minSize, particleSpeed]);

  return (
    <canvas
      ref={canvasRef}
      id={id}
      className={cn("h-full w-full", className)}
      style={{
        background: background || "transparent",
      }}
    />
  );
};
