'use client';

import React, { useEffect, useRef, useState } from 'react';

// --- 1. INTERACTIVE STAR BACKGROUND ---
export const StarField = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;

    const stars: { x: number; y: number; size: number; speed: number }[] = [];
    const numStars = 150;

    for (let i = 0; i < numStars; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * 1.5,
        speed: Math.random() * 0.5 + 0.1
      });
    }

    let animationFrameId: number;

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';

      stars.forEach((star) => {
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
        star.y -= star.speed;
        if (star.y < 0) {
          star.y = height;
          star.x = Math.random() * width;
        }
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    const handleResize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    };

    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas 
      ref={canvasRef} 
      className="fixed inset-0 z-[-1] pointer-events-none opacity-40 mix-blend-screen bg-[#050505]"
    />
  );
};

// --- 2. CUSTOM CURSOR ---
export const CustomCursor = () => {
  const cursorRef = useRef<HTMLDivElement>(null);
  const cursorDotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Only run on desktop
    if (window.matchMedia("(pointer: coarse)").matches) return;

    const moveCursor = (e: MouseEvent) => {
      if (cursorRef.current && cursorDotRef.current) {
        cursorRef.current.style.transform = `translate3d(${e.clientX - 16}px, ${e.clientY - 16}px, 0)`;
        cursorDotRef.current.style.transform = `translate3d(${e.clientX - 4}px, ${e.clientY - 4}px, 0)`;
      }
    };

    const addHoverState = () => {
      if (cursorRef.current) {
        cursorRef.current.classList.add('scale-150', 'bg-indigo-500/20', 'border-indigo-400');
        cursorRef.current.classList.remove('border-white/50');
      }
    };

    const removeHoverState = () => {
      if (cursorRef.current) {
        cursorRef.current.classList.remove('scale-150', 'bg-indigo-500/20', 'border-indigo-400');
        cursorRef.current.classList.add('border-white/50');
      }
    };

    window.addEventListener('mousemove', moveCursor);
    
    // Attach listeners to clickable elements globally
    const attachListeners = () => {
        const clickables = document.querySelectorAll('a, button, input, .cursor-pointer');
        clickables.forEach(el => {
            el.addEventListener('mouseenter', addHoverState);
            el.addEventListener('mouseleave', removeHoverState);
        });
    };

    // Run initially and observe DOM changes for new elements
    attachListeners();
    const observer = new MutationObserver(attachListeners);
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      window.removeEventListener('mousemove', moveCursor);
      observer.disconnect();
    };
  }, []);

  return (
    <>
      <div ref={cursorRef} className="fixed top-0 left-0 w-8 h-8 border border-white/50 rounded-full pointer-events-none z-[9999] transition-transform duration-100 ease-out hidden lg:block backdrop-blur-[1px]" />
      <div ref={cursorDotRef} className="fixed top-0 left-0 w-2 h-2 bg-white rounded-full pointer-events-none z-[9999] hidden lg:block" />
    </>
  );
};

export default function GlobalEffects() {
    return (
        <>
            <StarField />
            <CustomCursor />
        </>
    )
}
