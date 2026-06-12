"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { WifiOff, Database, Server, HardDrive } from "lucide-react";
import { getStorageMode, StorageMode } from "@/lib/db";

export default function OfflineBanner() {
  const [isOnline, setIsOnline] = useState(true);
  const [storageMode, setStorageMode] = useState<StorageMode>("local");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setIsOnline(navigator.onLine);
    
    const checkStorage = async () => {
      const mode = await getStorageMode();
      setStorageMode(mode);
    };
    
    checkStorage();

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Periodically re-check if database status changed
    const interval = setInterval(checkStorage, 5000);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      clearInterval(interval);
    };
  }, []);

  if (!mounted) return null;

  return (
    <div className="fixed top-4 left-4 right-4 md:top-auto md:bottom-6 md:left-6 md:right-auto z-40 flex flex-col gap-2 pointer-events-none">
      <AnimatePresence>
        {/* Offline Connection Status */}
        {!isOnline && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className="pointer-events-auto flex items-center gap-2 px-3.5 py-2 rounded-xl border border-rose-500/20 bg-rose-950/60 backdrop-blur-md text-rose-300 text-xs font-bold-readable shadow-lg shadow-rose-950/20 w-fit mx-auto md:mx-0"
          >
            <WifiOff className="h-3.5 w-3.5 text-rose-400" />
            <span>İnternet bağlantısı yoxdur (Oflayn rejim)</span>
          </motion.div>
        )}

        {/* Firebase Mode */}
        {storageMode === "firebase" && isOnline && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className="pointer-events-auto flex items-center gap-2 px-3.5 py-2 rounded-xl border border-emerald-500/20 bg-emerald-950/25 backdrop-blur-md text-emerald-400 text-xs font-bold-readable shadow-lg w-fit mx-auto md:mx-0"
          >
            <Server className="h-3.5 w-3.5 text-emerald-400 animate-pulse" />
            <span>Bulut verilənlər bazası aktivdir (Firebase)</span>
          </motion.div>
        )}

        {/* File Mode */}
        {storageMode === "file" && isOnline && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className="pointer-events-auto flex items-center gap-2 px-3.5 py-2 rounded-xl border border-blue-500/20 bg-blue-950/30 backdrop-blur-md text-blue-300 text-xs font-bold-readable shadow-lg w-fit mx-auto md:mx-0"
          >
            <HardDrive className="h-3.5 w-3.5 text-blue-400 animate-pulse" />
            <span>Sinxron fayl bazası aktivdir (Paylaşılan)</span>
          </motion.div>
        )}

        {/* Local Storage fallback */}
        {storageMode === "local" && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className="pointer-events-auto flex items-center gap-2 px-3.5 py-2 rounded-xl border border-amber-500/20 bg-amber-950/40 backdrop-blur-md text-amber-300 text-xs font-bold-readable shadow-lg shadow-amber-950/10 w-fit mx-auto md:mx-0"
          >
            <Database className="h-3.5 w-3.5 text-amber-400" />
            <span>Məlumatlar yerli yaddaşda saxlanılır (LocalStorage)</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
