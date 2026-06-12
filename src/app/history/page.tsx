"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  History, Calendar, Clock, Link2, Copy, Check, ChevronDown, 
  ChevronUp, Trash2, Search, ArrowUpDown, RefreshCw, FolderDown 
} from "lucide-react";
import { getHistory, deleteHistoryBatch } from "@/lib/db";
import { Batch } from "@/lib/types";
import { useToast } from "@/components/ui/Toast";
import GlassCard from "@/components/ui/GlassCard";
import Button from "@/components/ui/Button";

export default function HistoryPage() {
  const { toast } = useToast();
  
  // State variables
  const [history, setHistory] = useState<Batch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedBatchId, setExpandedBatchId] = useState<string | null>(null);
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);
  const [copiedBatchId, setCopiedBatchId] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");

  // Load history data
  const loadHistoryData = async () => {
    setIsLoading(true);
    try {
      const h = await getHistory();
      setHistory(h);
    } catch (e) {
      toast("Tarixçə yüklənərkən xəta baş verdi!", "error");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadHistoryData();
  }, []);

  // Delete batch
  const handleDeleteBatch = async (batchId: string) => {
    if (!confirm(`Bu tarixçə paketini (${batchId}) silmək istədiyinizə əminsiniz?`)) return;
    try {
      await deleteHistoryBatch(batchId);
      toast("Tarixçə paketi uğurla silindi!", "success");
      loadHistoryData();
    } catch (e) {
      toast("Silinmə zamanı xəta baş verdi!", "error");
    }
  };

  // Toggle expand/collapse
  const toggleExpand = (batchId: string) => {
    setExpandedBatchId(expandedBatchId === batchId ? null : batchId);
  };

  // Copy single link
  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedLinkId(id);
    toast("Link kopyalandı!", "success");
    setTimeout(() => setCopiedLinkId(null), 2000);
  };

  // Copy all links in batch (newline separated)
  const copyAllBatchLinks = (links: string[], batchId: string) => {
    const text = links.join("\n");
    navigator.clipboard.writeText(text);
    setCopiedBatchId(batchId);
    toast("Bütün linklər kopyalandı! (Toplu yükləməyə hazır)", "success");
    setTimeout(() => setCopiedBatchId(null), 2000);
  };

  // Sorting
  const toggleSort = () => {
    const order = sortOrder === "desc" ? "asc" : "desc";
    setSortOrder(order);
    setHistory([...history].sort((a, b) => {
      return order === "desc" ? b.timestamp - a.timestamp : a.timestamp - b.timestamp;
    }));
  };

  // Filter batches
  const filteredHistory = history.filter(batch => {
    const matchesSearch = 
      batch.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      batch.date.includes(searchQuery) ||
      batch.links.some(link => link.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesSearch;
  });

  return (
    <div className="space-y-8">
      {/* Header and stats */}
      <section className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-2.5">
            <History className="h-7 w-7 text-purple-400" />
            Yükləmə Tarixçəsi
          </h1>
          <p className="text-zinc-400 text-xs font-bold-readable mt-1">
            Sıfırlanmış və arxivə göndərilmiş bütün keçmiş növbələrin siyahısı.
          </p>
        </div>
        <Button variant="secondary" className="flex items-center gap-1.5" onClick={loadHistoryData} disabled={isLoading}>
          <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} /> Yenilə
        </Button>
      </section>

      {/* Filtering Controls */}
      <GlassCard hoverEffect={false} delay={0.1} className="p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
            <Search className="h-4.5 w-4.5" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Batch ID, tarix və ya link üzrə axtar..."
            className="w-full pl-10 pr-4 py-2.5 bg-zinc-900/40 border border-zinc-800 rounded-xl text-xs font-bold-readable focus:outline-none focus:ring-2 focus:ring-purple-500 text-white placeholder-zinc-500"
          />
        </div>

        <div className="flex gap-2">
          <Button variant="secondary" className="text-xs flex items-center gap-1.5 py-2.5 px-4" onClick={toggleSort}>
            <ArrowUpDown className="h-3.5 w-3.5" />
            Tarix: {sortOrder === "desc" ? "Əvvəlcə Yeni" : "Əvvəlcə Köhnə"}
          </Button>
        </div>
      </GlassCard>

      {/* History Batches Content */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="py-24 text-center">
            <LoaderPill />
          </div>
        ) : filteredHistory.length === 0 ? (
          <GlassCard hoverEffect={false} className="py-16 text-center space-y-4">
            <div className="mx-auto w-12 h-12 bg-zinc-900 border border-zinc-800 text-zinc-600 rounded-full flex items-center justify-center mb-2">
              <FolderDown className="h-6 w-6 text-purple-500/50" />
            </div>
            <p className="text-sm font-bold-readable text-zinc-400">Tarixçə boşdur.</p>
            <p className="text-xs text-zinc-500">
              {searchQuery ? "Axtarış kriteriyasına uyğun heç bir paket tapılmadı." : "Hələ ki sıfırlanmış növbə tarixçəsi yoxdur."}
            </p>
          </GlassCard>
        ) : (
          <AnimatePresence initial={false}>
            {filteredHistory.map((batch) => {
              const isExpanded = expandedBatchId === batch.id;
              return (
                <motion.div
                  key={batch.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                >
                  <GlassCard 
                    hoverEffect={!isExpanded} 
                    className={`p-5 transition-all duration-300 ${isExpanded ? "border-purple-500/20 shadow-[0_0_20px_rgba(168,85,247,0.05)] bg-zinc-900/60" : "bg-zinc-900/30"}`}
                  >
                    {/* Top Row: Info Summary */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      
                      {/* Left: ID & Date */}
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-black text-white">{batch.id}</span>
                          <span className="text-[10px] font-bold-readable bg-purple-500/10 text-purple-400 border border-purple-500/20 px-2 py-0.5 rounded">
                            {batch.itemCount} Link
                          </span>
                        </div>
                        <div className="flex items-center gap-4 text-xs text-zinc-400 font-bold-readable">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5 text-zinc-500" /> {batch.date}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-zinc-500" /> {batch.time}
                          </span>
                        </div>
                      </div>

                      {/* Right: Actions */}
                      <div className="flex items-center justify-start sm:justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-0 border-zinc-800/40">
                        
                        {/* Copy All Button */}
                        <Button 
                          variant="secondary" 
                          className="px-3 py-2 text-xs flex items-center gap-1.5 cursor-pointer"
                          onClick={() => copyAllBatchLinks(batch.links, batch.id)}
                        >
                          {copiedBatchId === batch.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-400" /> Kopyalandı
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" /> Bütün Linkləri Kopyala
                            </>
                          )}
                        </Button>

                        {/* Expand Button */}
                        <button
                          onClick={() => toggleExpand(batch.id)}
                          className="p-2 bg-zinc-800 text-zinc-300 border border-zinc-700/60 rounded-xl hover:bg-zinc-700 transition-colors cursor-pointer"
                          title={isExpanded ? "Yığcamlaşdır" : "Ətraflı bax"}
                        >
                          {isExpanded ? <ChevronUp className="h-4.5 w-4.5" /> : <ChevronDown className="h-4.5 w-4.5" />}
                        </button>

                        {/* Delete Button */}
                        <button
                          onClick={() => handleDeleteBatch(batch.id)}
                          className="p-2 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-xl hover:bg-rose-500/25 transition-colors cursor-pointer"
                          title="Tarixçəni sil"
                        >
                          <Trash2 className="h-4.5 w-4.5" />
                        </button>
                      </div>

                    </div>

                    {/* Expandable Links Area */}
                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.3 }}
                          className="overflow-hidden"
                        >
                          <div className="mt-5 pt-4 border-t border-zinc-800/80 space-y-3">
                            <h4 className="text-xs uppercase tracking-wider text-zinc-400 font-bold-readable mb-2">Mahnı Linkləri:</h4>
                            
                            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                              {batch.links.map((link, idx) => {
                                const uniqueId = `${batch.id}-${idx}`;
                                return (
                                  <div 
                                    key={uniqueId}
                                    className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-zinc-950/40 border border-zinc-900 text-xs font-bold-readable hover:border-zinc-800 transition-colors"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <span className="text-zinc-500 font-black">{(idx + 1).toString().padStart(2, "0")}.</span>
                                      <a
                                        href={link}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-zinc-300 hover:text-white hover:underline truncate max-w-[200px] sm:max-w-md md:max-w-xl"
                                        title={link}
                                      >
                                        {link}
                                      </a>
                                    </div>
                                    <button
                                      onClick={() => copyToClipboard(link, uniqueId)}
                                      className="p-1.5 text-zinc-400 hover:text-zinc-200 hover:bg-white/5 rounded transition-all cursor-pointer shrink-0"
                                      title="Kopyala"
                                    >
                                      {copiedLinkId === uniqueId ? (
                                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                                      ) : (
                                        <Copy className="h-3.5 w-3.5" />
                                      )}
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </GlassCard>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}

function LoaderPill() {
  return (
    <div className="inline-flex flex-col items-center gap-3">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-zinc-800 border-t-purple-500" />
      <span className="text-xs text-zinc-500 font-bold-readable uppercase tracking-wider animate-pulse">Yüklənir...</span>
    </div>
  );
}
