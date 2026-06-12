"use client";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger" | "ghost" | "cyan" | "emerald";
  isLoading?: boolean;
  glow?: boolean;
}

export default function Button({
  children,
  className,
  variant = "primary",
  isLoading = false,
  glow = false,
  ...props
}: ButtonProps) {
  const baseStyles = "relative inline-flex items-center justify-center rounded-xl px-5 py-3 text-sm font-bold-readable transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 disabled:pointer-events-none disabled:opacity-50 cursor-pointer overflow-hidden";

  const variants = {
    primary: "bg-purple-600 text-white hover:bg-purple-500",
    secondary: "bg-zinc-800 text-zinc-100 hover:bg-zinc-700 border border-zinc-700/50",
    danger: "bg-rose-600 text-white hover:bg-rose-500",
    ghost: "bg-transparent text-zinc-300 hover:bg-white/5",
    cyan: "bg-cyan-600 text-white hover:bg-cyan-500",
    emerald: "bg-emerald-600 text-white hover:bg-emerald-500",
  };

  const glows = {
    primary: "shadow-[0_0_15px_rgba(168,85,247,0.3)] hover:shadow-[0_0_20px_rgba(168,85,247,0.5)]",
    secondary: "",
    danger: "shadow-[0_0_15px_rgba(244,63,94,0.3)] hover:shadow-[0_0_20px_rgba(244,63,94,0.5)]",
    ghost: "",
    cyan: "shadow-[0_0_15px_rgba(6,182,212,0.3)] hover:shadow-[0_0_20px_rgba(6,182,212,0.5)]",
    emerald: "shadow-[0_0_15px_rgba(16,185,129,0.3)] hover:shadow-[0_0_20px_rgba(16,185,129,0.5)]",
  };

  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className={cn(
        baseStyles,
        variants[variant],
        glow && glows[variant],
        className
      )}
      disabled={isLoading || props.disabled}
      {...(props as any)}
    >
      {/* Glow reflection element */}
      <span className="absolute inset-0 w-full h-full bg-gradient-to-r from-white/0 via-white/10 to-white/0 transform translate-x-[-100%] hover:animate-shimmer pointer-events-none" />
      
      {isLoading ? (
        <div className="flex items-center space-x-2">
          <svg
            className="h-4 w-4 animate-spin text-current"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
          <span>Gözləyin...</span>
        </div>
      ) : (
        children
      )}
    </motion.button>
  );
}
