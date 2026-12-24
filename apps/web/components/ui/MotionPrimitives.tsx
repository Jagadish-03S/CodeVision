"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

/** Smooth page entrance wrapper respecting reduced motion. */
export function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

/** Staggered card wrapper with subtle hover elevation. */
export function MotionCard({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay, ease: [0.22, 1, 0.36, 1] }}
      className={`cv-card cv-card-interactive rounded-2xl ${className}`}
    >
      {children}
    </motion.div>
  );
}

/** Animated numerical counter for real database metrics. */
export function AnimatedCounter({
  value,
  duration = 550,
}: {
  value: number;
  duration?: number;
}) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || value === 0) {
      setDisplay(value);
      return;
    }

    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(eased * value));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);

  return <span>{display}</span>;
}

/** Live glowing status pulse dot. */
export function StatusPulse({
  tone = "emerald",
}: {
  tone?: "emerald" | "amber" | "cyan" | "red";
}) {
  const colors = {
    emerald: "bg-emerald-400",
    amber: "bg-amber-400",
    cyan: "bg-cv-cyan",
    red: "bg-red-400",
  };
  return (
    <span className="relative flex h-2.5 w-2.5">
      <span
        className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 ${colors[tone]}`}
      />
      <span
        className={`relative inline-flex h-2.5 w-2.5 rounded-full ${colors[tone]}`}
      />
    </span>
  );
}

/** Subtle ambient background lighting + grid layer for the dashboard shell. */
export function AmbientBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="absolute inset-0 cv-grid-overlay opacity-55" />
      <div className="absolute -top-32 left-1/4 h-[420px] w-[620px] rounded-full bg-cv-primary/10 blur-[130px] animate-pulse-slow" />
      <div
        className="absolute bottom-0 right-1/4 h-[360px] w-[520px] rounded-full bg-cv-secondary/8 blur-[120px] animate-pulse-slow"
        style={{ animationDelay: "1.8s" }}
      />
      <div className="absolute right-[-120px] top-1/3 h-[280px] w-[280px] rounded-full bg-cv-cyan/6 blur-[110px]" />
    </div>
  );
}

/** Compact animated SVG emblem representing CodeVision's intelligence engine. */
export function IntelligenceCoreEmblem() {
  return (
    <div className="relative hidden h-24 w-24 shrink-0 items-center justify-center sm:flex">
      <div className="absolute inset-0 rounded-full border border-cv-primary/25 animate-spin-slow" />
      <div
        className="absolute inset-2.5 rounded-full border border-dashed border-cv-cyan/35 animate-spin-slow"
        style={{ animationDirection: "reverse", animationDuration: "18s" }}
      />
      <div className="absolute inset-5 rounded-full bg-gradient-to-br from-cv-primary/25 via-cv-secondary/20 to-cv-cyan/25 blur-sm" />
      <svg
        width="40"
        height="40"
        viewBox="0 0 24 24"
        fill="none"
        className="relative z-10 animate-float"
        aria-hidden="true"
      >
        <path
          d="M12 2L20.5 7V17L12 22L3.5 17V7L12 2Z"
          stroke="#648BFF"
          strokeWidth="1.6"
        />
        <path
          d="M12 6.8L16.8 9.5V14.9L12 17.6L7.2 14.9V9.5L12 6.8Z"
          stroke="#38D9E8"
          strokeWidth="1.4"
        />
        <circle cx="12" cy="12" r="2.2" fill="#9875FF" />
      </svg>
    </div>
  );
}
