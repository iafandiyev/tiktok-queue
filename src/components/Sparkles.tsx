"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";

interface Sparkle {
  id: number;
  size: number;
  x: number;
  y: number;
  color: string;
  duration: number;
  delay: number;
}

const COLORS = [
  "rgba(168, 85, 247, 0.4)", // Violet
  "rgba(6, 182, 212, 0.35)",  // Cyan
  "rgba(236, 72, 153, 0.3)",  // Pink
  "rgba(16, 185, 129, 0.25)", // Emerald
];

export default function Sparkles() {
  const [sparkles, setSparkles] = useState<Sparkle[]>([]);

  useEffect(() => {
    // Generate random floating particles on client-side
    const list: Sparkle[] = [];
    for (let i = 0; i < 30; i++) {
      list.push({
        id: i,
        size: Math.random() * 4 + 2, // 2px to 6px
        x: Math.random() * 100, // percentage
        y: Math.random() * 100, // percentage
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        duration: Math.random() * 15 + 15, // 15s to 30s
        delay: Math.random() * -20, // Negative delay to start immediately
      });
    }
    setSparkles(list);
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-[-15] overflow-hidden">
      {sparkles.map((s) => (
        <motion.div
          key={s.id}
          className="absolute rounded-full"
          style={{
            width: s.size,
            height: s.size,
            left: `${s.x}%`,
            top: `${s.y}%`,
            backgroundColor: s.color,
            boxShadow: `0 0 ${s.size * 2}px ${s.color}`,
          }}
          animate={{
            y: ["0vh", "-100vh"],
            x: ["0vw", `${Math.random() * 20 - 10}vw`],
            opacity: [0, 0.8, 0.8, 0],
          }}
          transition={{
            duration: s.duration,
            repeat: Infinity,
            delay: s.delay,
            ease: "linear",
          }}
        />
      ))}
    </div>
  );
}
