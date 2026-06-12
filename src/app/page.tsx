"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link2, PlusCircle, Search, Music4, ListMusic, CheckCircle2, Loader2, Hourglass } from "lucide-react";
import { addQueueItem, subscribeQueue } from "@/lib/db";
import { QueueItem } from "@/lib/types";
import { useToast } from "@/components/ui/Toast";
import GlassCard from "@/components/ui/GlassCard";
import Button from "@/components/ui/Button";
import StatusBadge from "@/components/ui/StatusBadge";

export default function UserPanel() {
  const { toast } = useToast();
  const [url, setUrl] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResult, setSearchResult] = useState<{ found: boolean; item?: QueueItem; position?: number } | null>(null);

  // 1. Subscribe to Queue updates
  useEffect(() => {
    const unsubscribe = subscribeQueue((items) => {
      setQueue(items);
    });
    return () => unsubscribe();
  }, []);

  // 2. TikTok Link Validation
  const isValidTikTokUrl = (link: string): boolean => {
    try {
      const cleanLink = link.trim();
      if (!cleanLink.startsWith("http://") && !cleanLink.startsWith("https://")) {
        return false;
      }
      const parsed = new URL(cleanLink);
      const host = parsed.hostname.toLowerCase();
      return (
        host.endsWith("tiktok.com") || 
        host.includes(".tiktok.com")
      );
    } catch (_) {
      return false;
    }
  };

  // 3. Handle Link Submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUrl = url.trim();

    if (!cleanUrl) {
      toast("Zəhmət olmasa TikTok linkini daxil edin!", "error");
      return;
    }

    if (!isValidTikTokUrl(cleanUrl)) {
      toast("Daxil etdiyiniz link etibarlı TikTok linki deyil! (Məsələn: https://vt.tiktok.com/...)", "error");
      return;
    }

    // Check if link already exists in the active queue
    const exists = queue.some(item => item.link.toLowerCase() === cleanUrl.toLowerCase() && item.status !== "Tamamlandı");
    if (exists) {
      toast("Bu mahnı artıq aktiv növbədə mövcuddur!", "info");
      return;
    }

    setIsLoading(true);
    try {
      const newItem = await addQueueItem(cleanUrl);
      toast(`Mahnı uğurla növbəyə əlavə edildi! Nömrə: #${newItem.number}`, "success");
      setUrl("");
    } catch (error) {
      toast("Növbəyə əlavə edilərkən xəta baş verdi!", "error");
    } finally {
      setIsLoading(false);
    }
  };

  // 4. Handle Position Checker Search
  const handleCheckPosition = (query: string) => {
    setSearchQuery(query);
    if (!query.trim()) {
      setSearchResult(null);
      return;
    }

    const cleanQuery = query.trim().toLowerCase();
    
    // Find active items (Gözləyir or İşlənir)
    const activeItems = queue.filter(item => item.status !== "Tamamlandı");
    
    // Check if query is a number
    const targetNumber = parseInt(cleanQuery, 10);
    let foundIndex = -1;
    let foundItem: QueueItem | undefined;

    if (!isNaN(targetNumber)) {
      foundIndex = activeItems.findIndex(item => item.number === targetNumber);
      foundItem = activeItems[foundIndex];
    } else {
      // Search by link content
      foundIndex = activeItems.findIndex(item => item.link.toLowerCase().includes(cleanQuery));
      foundItem = activeItems[foundIndex];
    }

    if (foundIndex !== -1 && foundItem) {
      setSearchResult({
        found: true,
        item: foundItem,
        position: foundIndex + 1 // 1-indexed queue position
      });
    } else {
      // Check if it's already completed
      const completedItem = queue.find(item => 
        item.status === "Tamamlandı" && 
        (item.number === targetNumber || item.link.toLowerCase().includes(cleanQuery))
      );
      
      if (completedItem) {
        setSearchResult({
          found: true,
          item: completedItem,
          position: 0 // Indicates completed
        });
      } else {
        setSearchResult({ found: false });
      }
    }
  };

  // Helper stats
  const activeCount = queue.filter(i => i.status !== "Tamamlandı").length;
  const processingItem = queue.find(i => i.status === "İşlənir");

  return (
    <div className="space-y-10">
      {/* Hero Header Section */}
      <section className="text-center space-y-4 py-8">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6 }}
          className="inline-flex bg-purple-500/10 border border-purple-500/20 p-3 rounded-2xl glow-violet mb-2"
        >
          <Music4 className="h-8 w-8 text-purple-400" />
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="text-4xl md:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-white via-zinc-100 to-zinc-400 bg-clip-text text-transparent"
        >
          TikTok Musiqi Növbəsi
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="text-zinc-400 text-base md:text-lg max-w-md mx-auto"
        >
          TikTok linkini göndər və növbəyə əlavə et
        </motion.p>
      </section>

      {/* Main Panel Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Form & Position Checker */}
        <div className="lg:col-span-1 space-y-6">
          {/* Submission Form */}
          <GlassCard glowColor="violet" delay={0.1}>
            <h2 className="text-lg font-bold-readable flex items-center gap-2 mb-4 text-purple-400">
              <PlusCircle className="h-5 w-5" />
              Yeni Növbə Əlavə Et
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="tiktok-url" className="block text-xs text-zinc-400 mb-2 font-bold-readable uppercase tracking-wider">
                  TikTok Video / Mahnı Linki
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                    <Link2 className="h-4.5 w-4.5" />
                  </div>
                  <input
                    id="tiktok-url"
                    type="url"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://vt.tiktok.com/..."
                    className="w-full pl-10 pr-4 py-3 bg-zinc-900/50 border border-zinc-700/40 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300"
                    disabled={isLoading}
                  />
                </div>
              </div>
              <Button
                type="submit"
                variant="primary"
                glow
                isLoading={isLoading}
                className="w-full py-3.5"
              >
                Növbəyə Əlavə Et
              </Button>
            </form>
          </GlassCard>

          {/* Real-time Position Checker */}
          <GlassCard glowColor="cyan" delay={0.2}>
            <h2 className="text-lg font-bold-readable flex items-center gap-2 mb-3 text-cyan-400">
              <Search className="h-5 w-5" />
              Növbəni Yoxla
            </h2>
            <p className="text-xs text-zinc-400 mb-4 font-bold-readable">
              Linkinizi və ya Növbə Nömrənizi yazaraq hazırkı yerinizi öyrənin.
            </p>
            <div className="relative mb-4">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                <Search className="h-4.5 w-4.5" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleCheckPosition(e.target.value)}
                placeholder="Link və ya Növbə № (Məs: 3)"
                className="w-full pl-10 pr-4 py-2.5 bg-zinc-900/50 border border-zinc-700/40 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
              />
            </div>

            {/* Position Results Panel */}
            <AnimatePresence mode="wait">
              {searchResult && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  {searchResult.found && searchResult.item ? (
                    <div className="p-3 bg-zinc-900/60 border border-zinc-800 rounded-xl space-y-2.5">
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-zinc-400 font-bold-readable">
                          Növbə Nömrəsi: <span className="text-white">#{searchResult.item.number}</span>
                        </span>
                        <StatusBadge status={searchResult.item.status} />
                      </div>
                      
                      {searchResult.position !== undefined && (
                        <div className="text-sm">
                          {searchResult.position > 0 ? (
                            <p className="font-bold-readable text-cyan-400">
                              Siz növbədə <span className="text-white text-base">#{searchResult.position}</span>-ci yerdəsiniz.
                            </p>
                          ) : (
                            <p className="font-bold-readable text-emerald-400 flex items-center gap-1.5">
                              <CheckCircle2 className="h-4 w-4" /> Mahnınız tamamlandı!
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="p-3 bg-rose-950/20 border border-rose-500/10 rounded-xl text-center">
                      <p className="text-xs text-rose-400 font-bold-readable">Aktiv növbədə tapılmadı.</p>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </GlassCard>

          {/* Quick Stats Panel */}
          <GlassCard glowColor="none" hoverEffect={false} delay={0.25} className="bg-zinc-900/30 border-zinc-900/60 p-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-3 rounded-xl bg-zinc-900/40 border border-zinc-800/40">
                <span className="block text-2xl font-black text-purple-400">{activeCount}</span>
                <span className="text-[10px] text-zinc-400 uppercase tracking-wider font-bold-readable">Aktiv Növbə</span>
              </div>
              <div className="text-center p-3 rounded-xl bg-zinc-900/40 border border-zinc-800/40">
                <span className="block text-2xl font-black text-cyan-400">{queue.length}</span>
                <span className="text-[10px] text-zinc-400 uppercase tracking-wider font-bold-readable">Ümumi Növbə</span>
              </div>
            </div>
          </GlassCard>
        </div>

        {/* Right Column: Queue Timeline */}
        <div className="lg:col-span-2 space-y-6">
          <GlassCard glowColor="none" hoverEffect={false} delay={0.15}>
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-zinc-800/60">
              <h2 className="text-lg font-bold-readable flex items-center gap-2">
                <ListMusic className="h-5 w-5 text-purple-400" />
                Musiqi Növbəsi Siyahısı
              </h2>
              <span className="text-xs bg-purple-500/10 text-purple-400 px-3 py-1 rounded-full font-bold-readable border border-purple-500/20">
                Real-Time Yenilənir
              </span>
            </div>

            {/* Currently Processing Banner */}
            {processingItem && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="mb-6 p-4 rounded-xl border border-cyan-500/30 bg-cyan-950/20 flex items-center justify-between shadow-lg shadow-cyan-950/10 glow-cyan"
              >
                <div className="flex items-center gap-3">
                  <div className="bg-cyan-500/20 p-2 rounded-lg">
                    <Loader2 className="h-5 w-5 text-cyan-400 animate-spin" />
                  </div>
                  <div>
                    <span className="text-xs text-cyan-400 font-bold-readable uppercase tracking-wider">İndi Hazırlanır</span>
                    <a
                      href={processingItem.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block text-sm font-bold-readable text-white hover:underline truncate max-w-[200px] sm:max-w-xs md:max-w-md"
                    >
                      TikTok Nömrə #{processingItem.number}
                    </a>
                  </div>
                </div>
                <StatusBadge status="İşlənir" />
              </motion.div>
            )}

            {/* Timeline Queue List */}
            <div className="space-y-4">
              <AnimatePresence initial={false}>
                {queue.length === 0 ? (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="py-16 text-center space-y-4"
                  >
                    <motion.div
                      animate={{ y: [0, -8, 0] }}
                      transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                      className="inline-flex bg-zinc-900 border border-zinc-800 p-4 rounded-full text-zinc-600 mb-2"
                    >
                      <Hourglass className="h-8 w-8 text-purple-400/50" />
                    </motion.div>
                    <p className="text-sm font-bold-readable text-zinc-400">Növbə hazırda boşdur.</p>
                    <p className="text-xs text-zinc-500">İlk mahnını yuxarıdakı form vasitəsilə əlavə et!</p>
                  </motion.div>
                ) : (
                  queue.map((item, index) => (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20, scale: 0.95 }}
                      transition={{ type: "spring", stiffness: 500, damping: 35 }}
                      className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl border transition-all duration-300 ${
                        item.status === "İşlənir"
                          ? "bg-cyan-500/5 border-cyan-500/20"
                          : item.status === "Tamamlandı"
                          ? "bg-zinc-900/20 border-zinc-800/40 opacity-60"
                          : "bg-zinc-900/40 border-zinc-800/80 hover:border-zinc-700/60"
                      }`}
                    >
                      <div className="flex items-center gap-3 w-full sm:w-auto">
                        <div className={`h-10 w-10 shrink-0 flex items-center justify-center rounded-lg text-sm font-black border ${
                          item.status === "İşlənir"
                            ? "bg-cyan-500/20 border-cyan-500/30 text-cyan-400"
                            : item.status === "Tamamlandı"
                            ? "bg-zinc-900 border-zinc-800 text-zinc-500"
                            : "bg-purple-500/10 border-purple-500/20 text-purple-400"
                        }`}>
                          #{item.number}
                        </div>
                        <div className="min-w-0 flex-1">
                          <a
                            href={item.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block text-sm font-bold-readable text-zinc-200 hover:text-white hover:underline truncate max-w-[250px] sm:max-w-[180px] md:max-w-[280px]"
                            title={item.link}
                          >
                            {item.link}
                          </a>
                          <span className="block text-[10px] text-zinc-500 font-bold-readable mt-0.5">
                            Yaradıldı: {item.date} - {item.time}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto shrink-0 border-t sm:border-0 border-zinc-800/40 pt-2 sm:pt-0">
                        <span className="text-[10px] text-zinc-500 font-bold-readable sm:hidden">Status:</span>
                        <StatusBadge status={item.status} />
                      </div>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>
          </GlassCard>
        </div>
        
      </div>
    </div>
  );
}
