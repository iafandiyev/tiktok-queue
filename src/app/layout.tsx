"use client";

import React, { useEffect, useState } from "react";
import { ToastProvider } from "@/components/ui/Toast";
import Sparkles from "@/components/Sparkles";
import OfflineBanner from "@/components/OfflineBanner";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Music, LayoutDashboard, History, Sun, Moon } from "lucide-react";
import "./globals.css";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Load theme from localStorage
    const savedTheme = localStorage.getItem("tiktok_theme") as "dark" | "light" | null;
    if (savedTheme === "light") {
      setTheme("light");
      document.body.classList.add("light-mode");
    } else {
      document.body.classList.remove("light-mode");
    }

    // Register Service Worker for PWA
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js").then(
          (reg) => console.log("PWA Service Worker registered with scope: ", reg.scope),
          (err) => console.warn("PWA Service Worker registration failed: ", err)
        );
      });
    }
  }, []);

  const toggleTheme = () => {
    if (theme === "dark") {
      setTheme("light");
      document.body.classList.add("light-mode");
      localStorage.setItem("tiktok_theme", "light");
    } else {
      setTheme("dark");
      document.body.classList.remove("light-mode");
      localStorage.setItem("tiktok_theme", "dark");
    }
  };

  const navItems = [
    { href: "/", label: "Ana Səhifə", icon: Music },
    { href: "/admin", label: "Admin Paneli", icon: LayoutDashboard },
    { href: "/history", label: "Tarixçə", icon: History },
  ];

  return (
    <html lang="az" className="h-full antialiased dark">
      <head>
        <title>TikTok Musiqi Növbəsi - Premium Növbə Sistemi</title>
        <meta name="description" content="TikTok musiqi növbəsi tətbiqi - TikTok linkini göndərin və real vaxt növbəsinə əlavə edin." />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=0" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/icons/icon-192x192.png" />
      </head>
      <body className="min-h-full flex flex-col bg-zinc-950 text-zinc-100 overflow-x-hidden pb-24 md:pb-6 selection:bg-purple-500/30 selection:text-white">
        {mounted && (
          <ToastProvider>
            {/* Animated particles in background */}
            <Sparkles />
            
            {/* Floating ambient blobs */}
            <div className="animated-bg">
              <div className="bg-blob blob-1" />
              <div className="bg-blob blob-2" />
              <div className="bg-blob blob-3" />
            </div>

            {/* Desktop Header Navigation */}
            <header className="sticky top-0 z-30 w-full hidden md:block px-6 py-4">
              <div className="max-w-6xl mx-auto glass-panel rounded-2xl px-6 py-4 flex items-center justify-between shadow-lg">
                <Link href="/" className="flex items-center gap-2.5 text-white group">
                  <div className="bg-purple-600/25 p-2 rounded-xl border border-purple-500/30 group-hover:scale-110 transition-transform duration-300">
                    <Music className="h-5 w-5 text-purple-400" />
                  </div>
                  <span className="text-lg font-extrabold tracking-tight bg-gradient-to-r from-white via-zinc-100 to-zinc-400 bg-clip-text text-transparent">
                    TikTok Musiqi Növbəsi
                  </span>
                </Link>

                <nav className="flex items-center gap-1.5">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm transition-all duration-300 font-bold-readable ${
                          isActive
                            ? "bg-purple-600 text-white shadow-[0_0_15px_rgba(168,85,247,0.35)]"
                            : "text-zinc-400 hover:text-white hover:bg-white/5"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        {item.label}
                      </Link>
                    );
                  })}
                  
                  {/* Theme Switcher Button */}
                  <button
                    onClick={toggleTheme}
                    className="p-2.5 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-all duration-300 ml-2 cursor-pointer"
                    title="Temanı Dəyiş"
                  >
                    {theme === "dark" ? <Sun className="h-4.5 w-4.5 text-amber-400" /> : <Moon className="h-4.5 w-4.5 text-purple-400" />}
                  </button>
                </nav>
              </div>
            </header>

            {/* Main Application Container */}
            <main className="flex-1 max-w-6xl w-full mx-auto px-4 md:px-6 py-6 z-10">
              {children}
            </main>

            {/* Mobile Bottom Dock Navigation (iPhone/Android/Tablet layout) */}
            <nav className="md:hidden fixed bottom-6 left-1/2 transform -translate-x-1/2 z-40 w-[90%] max-w-md">
              <div className="glass-panel rounded-full px-6 py-3 flex items-center justify-between shadow-2xl border-white/10">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex flex-col items-center gap-1 p-2 rounded-2xl transition-all duration-300 relative ${
                        isActive ? "text-purple-400 scale-105" : "text-zinc-500 hover:text-zinc-300"
                      }`}
                    >
                      {isActive && (
                        <span className="absolute -top-1 w-1 h-1 bg-purple-500 rounded-full shadow-[0_0_8px_#a855f7]" />
                      )}
                      <Icon className="h-5.5 w-5.5" />
                      <span className="text-[10px] font-bold-readable">{item.label}</span>
                    </Link>
                  );
                })}

                {/* Theme Toggle in Mobile Dock */}
                <button
                  onClick={toggleTheme}
                  className="flex flex-col items-center gap-1 p-2 text-zinc-500 hover:text-zinc-300 transition-all duration-300 cursor-pointer"
                >
                  {theme === "dark" ? (
                    <>
                      <Sun className="h-5.5 w-5.5 text-amber-400" />
                      <span className="text-[10px] font-bold-readable">Açıq</span>
                    </>
                  ) : (
                    <>
                      <Moon className="h-5.5 w-5.5 text-purple-400" />
                      <span className="text-[10px] font-bold-readable">Qaranlıq</span>
                    </>
                  )}
                </button>
              </div>
            </nav>

            {/* Global Connection & DB Status pill */}
            <OfflineBanner />
          </ToastProvider>
        )}
      </body>
    </html>
  );
}
