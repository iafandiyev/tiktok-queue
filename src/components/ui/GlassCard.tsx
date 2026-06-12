"use client";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  animate?: boolean;
  hoverEffect?: boolean;
  glowColor?: "cyan" | "emerald" | "orange" | "violet" | "none";
  delay?: number;
}

export default function GlassCard({
  children,
  className,
  animate = true,
  hoverEffect = true,
  glowColor = "none",
  delay = 0,
}: GlassCardProps) {
  const glowClasses = {
    cyan: "hover:border-cyan-500/30 hover:shadow-[0_0_25px_rgba(6,182,212,0.15)]",
    emerald: "hover:border-emerald-500/30 hover:shadow-[0_0_25px_rgba(16,185,129,0.15)]",
    orange: "hover:border-orange-500/30 hover:shadow-[0_0_25px_rgba(249,115,22,0.15)]",
    violet: "hover:border-purple-500/30 hover:shadow-[0_0_30px_rgba(168,85,247,0.2)]",
    none: "",
  };

  return (
    <motion.div
      initial={animate ? { opacity: 0, y: 20 } : undefined}
      animate={animate ? { opacity: 1, y: 0 } : undefined}
      transition={
        animate
          ? {
              duration: 0.5,
              ease: [0.16, 1, 0.3, 1] as [number, number, number, number],
              delay,
            }
          : undefined
      }
      className={cn(
        "glass-panel rounded-2xl p-6 text-white overflow-hidden relative",
        hoverEffect && "transition-all duration-300 hover:translate-y-[-4px]",
        glowColor !== "none" && glowClasses[glowColor],
        className
      )}
    >
      {/* Subtle overlay to enhance contrast */}
      <div className="absolute inset-0 bg-gradient-to-b from-white/[0.02] to-transparent pointer-events-none" />
      <div className="relative z-10">{children}</div>
    </motion.div>
  );
}
