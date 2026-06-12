"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Lock, KeyRound, User, LogOut, Trash2, Edit2, Check, X, 
  BarChart3, RefreshCw, Download, FileSpreadsheet, FileJson, 
  Settings, History, Search, ClipboardList, CheckCircle 
} from "lucide-react";
import { 
  getQueue, updateQueueItemStatus, deleteQueueItem, editQueueItem, 
  archiveQueue, getStats, getLogs, clearLogs, subscribeQueue 
} from "@/lib/db";
import { QueueItem, AdminLog, Stats } from "@/lib/types";
import { useToast } from "@/components/ui/Toast";
import GlassCard from "@/components/ui/GlassCard";
import Button from "@/components/ui/Button";
import StatusBadge from "@/components/ui/StatusBadge";

export default function AdminPanel() {
  const { toast } = useToast();
  
  // Auth state
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authError, setAuthError] = useState("");

  // Data state
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [stats, setStats] = useState<Stats>({ totalLinks: 0, todayLinks: 0, lastActivity: "Yüklənir..." });
  const [logs, setLogs] = useState<AdminLog[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [logSearchQuery, setLogSearchQuery] = useState("");
  
  // Loading & Edit state
  const [isActionLoading, setIsActionLoading] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingLink, setEditingLink] = useState("");
  
  // Modals state
  const [showResetSuccess, setShowResetSuccess] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  // 1. Authenticate check on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const loggedIn = sessionStorage.getItem("tiktok_admin_logged_in") === "true";
      if (loggedIn) setIsLoggedIn(true);
    }
  }, []);

  // 2. Fetch stats and logs when logged in
  const refreshDashboardData = async () => {
    try {
      const s = await getStats();
      const l = await getLogs();
      setStats(s);
      setLogs(l);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (!isLoggedIn) return;
    
    // Subscribe to queue changes
    const unsubscribe = subscribeQueue((items) => {
      setQueue(items);
      refreshDashboardData();
    });

    refreshDashboardData();

    return () => unsubscribe();
  }, [isLoggedIn]);

  // 3. Login submit
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    
    if (username === "admin" && password === "admin123") {
      setIsLoggedIn(true);
      sessionStorage.setItem("tiktok_admin_logged_in", "true");
      toast("Admin panelinə uğurla daxil oldunuz!", "success");
    } else {
      setAuthError("İstifadəçi adı və ya şifrə yanlışdır!");
      toast("Daxilolma uğursuz oldu!", "error");
    }
  };

  // 4. Logout
  const handleLogout = () => {
    setIsLoggedIn(false);
    sessionStorage.removeItem("tiktok_admin_logged_in");
    toast("Panel çıxışı tamamlandı.", "info");
  };

  // 5. Update Status
  const handleStatusChange = async (id: string, newStatus: QueueItem["status"]) => {
    setIsActionLoading(id);
    try {
      await updateQueueItemStatus(id, newStatus);
      toast("Status uğurla yeniləndi!", "success");
      await refreshDashboardData();
    } catch (e) {
      toast("Status yenilənərkən xəta baş verdi!", "error");
    } finally {
      setIsActionLoading(null);
    }
  };

  // 6. Delete Item
  const handleDeleteItem = async (id: string) => {
    if (!confirm("Bu elementi növbədən silmək istədiyinizə əminsiniz?")) return;
    setIsActionLoading(id);
    try {
      await deleteQueueItem(id);
      toast("Mahnı növbədən silindi!", "success");
      await refreshDashboardData();
    } catch (e) {
      toast("Silinmə zamanı xəta baş verdi!", "error");
    } finally {
      setIsActionLoading(null);
    }
  };

  // 7. Inline Edit controls
  const startEditing = (item: QueueItem) => {
    setEditingId(item.id);
    setEditingLink(item.link);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditingLink("");
  };

  const saveEditing = async (id: string) => {
    if (!editingLink.trim()) {
      toast("Link boş ola bilməz!", "error");
      return;
    }
    setIsActionLoading(id);
    try {
      await editQueueItem(id, editingLink.trim());
      toast("Link uğurla redaktə edildi!", "success");
      setEditingId(null);
      await refreshDashboardData();
    } catch (e) {
      toast("Yenilənmə zamanı xəta baş verdi!", "error");
    } finally {
      setIsActionLoading(null);
    }
  };

  // 8. "Mahnılar Yükləndi" Reset trigger
  const handleResetQueue = async () => {
    if (queue.length === 0) {
      toast("Növbə onsuz da boşdur!", "info");
      setShowResetConfirm(false);
      return;
    }

    try {
      await archiveQueue();
      setShowResetConfirm(false);
      setShowResetSuccess(true);
      toast("Mahnılar yükləndi! Növbə sıfırlandı.", "success");
      await refreshDashboardData();
      
      // Auto-hide success splash after 3.5 seconds
      setTimeout(() => {
        setShowResetSuccess(false);
      }, 3500);
    } catch (error: any) {
      toast(error.message || "Sıfırlama zamanı xəta baş verdi!", "error");
    }
  };

  // 9. Clear Log History
  const handleClearLogs = async () => {
    if (!confirm("Bütün admin loglarını silmək istəyirsiniz?")) return;
    await clearLogs();
    toast("Log tarixçəsi təmizləndi.", "success");
    await refreshDashboardData();
  };

  // 10. Data Export Functions
  const handleExportJSON = () => {
    if (queue.length === 0) {
      toast("Növbədə heç bir məlumat yoxdur!", "info");
      return;
    }
    const jsonStr = JSON.stringify(queue, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `tiktok_nobbe_aktiv_${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    toast("JSON faylı uğurla yükləndi", "success");
  };

  const handleExportCSV = () => {
    if (queue.length === 0) {
      toast("Növbədə heç bir məlumat yoxdur!", "info");
      return;
    }
    const headers = ["Nömrə", "TikTok Linki", "Tarix", "Saat", "Status"];
    const rows = queue.map(item => [
      item.number,
      item.link,
      item.date,
      item.time,
      item.status
    ]);
    const csvContent = [
      headers.join(","),
      ...rows.map(row => row.map(val => `"${String(val).replace(/"/g, '""')}"`).join(","))
    ].join("\n");
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `tiktok_nobbe_aktiv_${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast("CSV faylı uğurla yükləndi (Excel uyğun)", "success");
  };

  // Filter lists
  const filteredQueue = queue.filter(item => 
    item.link.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.number.toString().includes(searchQuery) ||
    item.status.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredLogs = logs.filter(log => 
    log.action.toLowerCase().includes(logSearchQuery.toLowerCase()) ||
    log.details.toLowerCase().includes(logSearchQuery.toLowerCase())
  );

  // Authentication Guard Screen
  if (!isLoggedIn) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center px-4">
        <GlassCard glowColor="violet" hoverEffect={false} className="w-full max-w-md p-8 bg-zinc-900/60 border-zinc-800">
          <div className="flex flex-col items-center gap-3 text-center mb-8">
            <div className="bg-purple-600/10 border border-purple-500/20 p-3.5 rounded-2xl glow-violet">
              <Lock className="h-6 w-6 text-purple-400" />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white">Admin Girişi</h1>
            <p className="text-zinc-400 text-xs font-bold-readable">
              TikTok musiqi növbəsini idarə etmək üçün daxil olun.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-xs text-zinc-400 mb-2 font-bold-readable uppercase tracking-wider">
                İstifadəçi adı
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                  <User className="h-4.5 w-4.5" />
                </div>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin"
                  className="w-full pl-10 pr-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-2 font-bold-readable uppercase tracking-wider">
                Şifrə
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                  <KeyRound className="h-4.5 w-4.5" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                />
              </div>
            </div>

            {authError && (
              <p className="text-rose-400 text-xs font-bold-readable text-center">{authError}</p>
            )}

            <Button type="submit" variant="primary" glow className="w-full py-3.5 mt-2">
              Daxil Ol
            </Button>
          </form>
        </GlassCard>
      </div>
    );
  }

  return (
    <div className="space-y-8 relative">
      
      {/* Reset Confirmation Overlay Modal */}
      <AnimatePresence>
        {showResetConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="glass-panel w-full max-w-md p-6 rounded-2xl text-center space-y-4"
            >
              <div className="mx-auto w-12 h-12 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-full flex items-center justify-center mb-2 animate-bounce">
                <RefreshCw className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold-readable text-white">Mahnılar Yükləndi?</h3>
              <p className="text-zinc-400 text-sm font-bold-readable">
                Aktiv növbədəki <b>{queue.length}</b> link tarixçəyə köçürüləcək, növbə sıfırlanacaq və sayğac 1-dən başlayacaqdır. Davam edilsin?
              </p>
              <div className="flex gap-3 pt-2">
                <Button variant="secondary" className="flex-1 py-3" onClick={() => setShowResetConfirm(false)}>
                  Xeyr, İmtina Et
                </Button>
                <Button variant="emerald" glow className="flex-1 py-3" onClick={handleResetQueue}>
                  Bəli, Sıfırla
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fullscreen Success Reset Splash Animation */}
      <AnimatePresence>
        {showResetSuccess && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-lg"
          >
            <motion.div
              initial={{ scale: 0.8, rotate: -10 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ type: "spring", stiffness: 200, damping: 15 }}
              className="text-center space-y-4 p-8 max-w-sm"
            >
              <div className="mx-auto w-24 h-24 bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 rounded-full flex items-center justify-center shadow-[0_0_50px_rgba(16,185,129,0.3)] mb-4">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2, type: "spring" }}
                >
                  <CheckCircle className="h-16 w-16" />
                </motion.div>
              </div>
              <motion.h2
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="text-3xl font-black text-white"
              >
                Mahnılar Yükləndi!
              </motion.h2>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6 }}
                className="text-zinc-400 text-sm font-bold-readable"
              >
                Mövcud növbə arxivə göndərildi. Aktiv siyahı tam sıfırlandı.
              </motion.p>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.8 }}
                className="pt-4"
              >
                <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-black block">Siyahı sıfırlanır...</span>
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header and Logout */}
      <section className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight">Admin İdarəetmə Paneli</h1>
          <p className="text-zinc-400 text-xs font-bold-readable">Növbəni tənzimləyin, statusları dəyişin və arxivi idarə edin.</p>
        </div>
        <Button variant="secondary" className="flex items-center gap-2" onClick={handleLogout}>
          <LogOut className="h-4 w-4" /> Çıxış Et
        </Button>
      </section>

      {/* Statistics dashboard panel */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <GlassCard hoverEffect={false} glowColor="violet">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-zinc-400 text-xs font-bold-readable uppercase tracking-wider">Ümumi Link Sayı</span>
              <h3 className="text-3xl font-black text-white mt-1">{stats.totalLinks}</h3>
            </div>
            <div className="bg-purple-600/10 border border-purple-500/20 p-3 rounded-xl">
              <BarChart3 className="h-5 w-5 text-purple-400" />
            </div>
          </div>
        </GlassCard>

        <GlassCard hoverEffect={false} glowColor="cyan">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-zinc-400 text-xs font-bold-readable uppercase tracking-wider">Bugünkü Linklər</span>
              <h3 className="text-3xl font-black text-white mt-1">{stats.todayLinks}</h3>
            </div>
            <div className="bg-cyan-600/10 border border-cyan-500/20 p-3 rounded-xl">
              <ClipboardList className="h-5 w-5 text-cyan-400" />
            </div>
          </div>
        </GlassCard>

        <GlassCard hoverEffect={false} glowColor="none">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-zinc-400 text-xs font-bold-readable uppercase tracking-wider">Son Aktivlik</span>
              <h3 className="text-sm font-bold-readable text-white mt-3 truncate max-w-[180px] sm:max-w-xs">{stats.lastActivity}</h3>
            </div>
            <div className="bg-zinc-800/60 border border-zinc-700/50 p-3 rounded-xl">
              <History className="h-5 w-5 text-zinc-400" />
            </div>
          </div>
        </GlassCard>
      </section>

      {/* "Mahnılar Yükləndi" reset button action card */}
      <GlassCard hoverEffect={false} glowColor="emerald" className="bg-emerald-950/10 border-emerald-500/20 p-6 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-1 text-center md:text-left">
          <h3 className="text-xl font-bold-readable text-emerald-400">Yükləmələr Uğurla Tamamlandı?</h3>
          <p className="text-sm text-zinc-400 font-bold-readable">
            Bütün aktiv növbədəki mahnılar yüklənib bitdikdən sonra növbəni sıfırlamaq üçün bu düyməyə basın.
          </p>
        </div>
        <Button 
          variant="emerald" 
          glow 
          className="w-full md:w-auto px-8 py-4 text-base"
          onClick={() => setShowResetConfirm(true)}
          disabled={queue.length === 0}
        >
          <RefreshCw className="h-5 w-5 mr-2 animate-spin" style={{ animationDuration: "8s" }} />
          Mahnılar Yükləndi
        </Button>
      </GlassCard>

      {/* Main Grid: Left is Queue Table, Right is Logs */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        
        {/* Active Queue Table */}
        <div className="xl:col-span-2 space-y-6">
          <GlassCard hoverEffect={false} className="p-0 overflow-hidden">
            
            {/* Header controls inside Table panel */}
            <div className="p-6 border-b border-zinc-800/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <h2 className="text-lg font-bold-readable flex items-center gap-2">
                <Settings className="h-5 w-5 text-purple-400" />
                Aktiv Növbə Siyahısı
              </h2>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                {/* Search */}
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-500">
                    <Search className="h-4 w-4" />
                  </div>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Mahnılarda axtar..."
                    className="w-full sm:w-48 pl-9 pr-3 py-1.5 bg-zinc-950 border border-zinc-800 rounded-lg text-xs font-bold-readable focus:outline-none focus:ring-1 focus:ring-purple-500 text-white placeholder-zinc-500"
                  />
                </div>

                {/* Export menu */}
                <div className="flex gap-2 shrink-0">
                  <Button variant="secondary" className="px-3.5 py-2 text-xs flex items-center gap-1.5" onClick={handleExportCSV}>
                    <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-400" /> Export CSV
                  </Button>
                  <Button variant="secondary" className="px-3.5 py-2 text-xs flex items-center gap-1.5" onClick={handleExportJSON}>
                    <FileJson className="h-3.5 w-3.5 text-cyan-400" /> Export JSON
                  </Button>
                </div>
              </div>
            </div>

            {/* Table Area */}
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-zinc-800 text-[10px] uppercase tracking-wider text-zinc-400 bg-zinc-950/20 font-bold-readable">
                    <th className="py-4 px-6 text-center w-16">№</th>
                    <th className="py-4 px-4">TikTok Linki</th>
                    <th className="py-4 px-4 w-28">Tarix / Saat</th>
                    <th className="py-4 px-4 w-36">Status</th>
                    <th className="py-4 px-6 text-right w-32">Əməliyyatlar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-900">
                  {filteredQueue.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-sm text-zinc-500 font-bold-readable">
                        {searchQuery ? "Axtarışa uyğun element tapılmadı." : "Növbədə element yoxdur."}
                      </td>
                    </tr>
                  ) : (
                    filteredQueue.map((item) => (
                      <tr 
                        key={item.id} 
                        className={`hover:bg-zinc-900/20 transition-colors ${
                          item.status === "İşlənir" 
                            ? "bg-cyan-500/[0.02]" 
                            : item.status === "Tamamlandı" 
                            ? "opacity-50" 
                            : ""
                        }`}
                      >
                        {/* Number */}
                        <td className="py-4 px-6 text-center font-black text-sm text-purple-400">
                          #{item.number}
                        </td>

                        {/* Link */}
                        <td className="py-4 px-4 max-w-[200px] sm:max-w-xs md:max-w-md">
                          {editingId === item.id ? (
                            <input
                              type="text"
                              value={editingLink}
                              onChange={(e) => setEditingLink(e.target.value)}
                              className="w-full px-2 py-1 bg-zinc-950 border border-zinc-800 rounded text-xs text-white"
                              disabled={isActionLoading === item.id}
                            />
                          ) : (
                            <a
                              href={item.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block text-xs text-zinc-200 hover:text-white hover:underline truncate"
                              title={item.link}
                            >
                              {item.link}
                            </a>
                          )}
                        </td>

                        {/* DateTime */}
                        <td className="py-4 px-4 text-[10px] text-zinc-500 font-bold-readable whitespace-nowrap">
                          <div>{item.date}</div>
                          <div>{item.time}</div>
                        </td>

                        {/* Status Select */}
                        <td className="py-4 px-4">
                          <select
                            value={item.status}
                            onChange={(e) => handleStatusChange(item.id, e.target.value as any)}
                            disabled={isActionLoading === item.id}
                            className={`px-2 py-1 text-xs rounded border bg-zinc-900 border-zinc-700 text-white font-bold-readable focus:outline-none ${
                              item.status === "İşlənir"
                                ? "text-cyan-400 border-cyan-500/30"
                                : item.status === "Tamamlandı"
                                ? "text-emerald-400 border-emerald-500/30"
                                : "text-orange-400 border-orange-500/30"
                            }`}
                          >
                            <option value="Gözləyir">Gözləyir</option>
                            <option value="İşlənir">İşlənir</option>
                            <option value="Tamamlandı">Tamamlandı</option>
                          </select>
                        </td>

                        {/* Actions */}
                        <td className="py-4 px-6 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {editingId === item.id ? (
                              <>
                                <button
                                  onClick={() => saveEditing(item.id)}
                                  disabled={isActionLoading === item.id}
                                  className="p-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded hover:bg-emerald-500/25 transition-colors cursor-pointer"
                                  title="Yadda saxla"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  onClick={cancelEditing}
                                  disabled={isActionLoading === item.id}
                                  className="p-1 bg-zinc-800 text-zinc-400 border border-zinc-700 rounded hover:bg-zinc-700 transition-colors cursor-pointer"
                                  title="İmtina"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  onClick={() => startEditing(item)}
                                  disabled={isActionLoading !== null}
                                  className="p-1 bg-zinc-800 text-zinc-300 border border-zinc-700/50 rounded hover:bg-zinc-700 transition-colors cursor-pointer"
                                  title="Redaktə et"
                                >
                                  <Edit2 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteItem(item.id)}
                                  disabled={isActionLoading !== null}
                                  className="p-1 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded hover:bg-rose-500/25 transition-colors cursor-pointer"
                                  title="Sil"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>

                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </GlassCard>
        </div>

        {/* Admin Logs Panel */}
        <div className="xl:col-span-1 space-y-6">
          <GlassCard hoverEffect={false} className="p-6 h-full flex flex-col min-h-[450px]">
            <div className="flex justify-between items-center mb-5 pb-3 border-b border-zinc-800/80 shrink-0">
              <h2 className="text-lg font-bold-readable flex items-center gap-2">
                <ClipboardList className="h-5 w-5 text-purple-400" />
                Admin Logları
              </h2>
              <button 
                onClick={handleClearLogs}
                className="text-[10px] font-bold-readable text-rose-400 hover:text-rose-300 border border-rose-500/10 px-2.5 py-1 rounded bg-rose-500/5 hover:bg-rose-500/10 cursor-pointer transition-colors"
              >
                Sil
              </button>
            </div>

            {/* Search Logs */}
            <div className="relative mb-4 shrink-0">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-500">
                <Search className="h-3.5 w-3.5" />
              </div>
              <input
                type="text"
                value={logSearchQuery}
                onChange={(e) => setLogSearchQuery(e.target.value)}
                placeholder="Loglarda axtar..."
                className="w-full pl-9 pr-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs font-bold-readable focus:outline-none focus:ring-1 focus:ring-purple-500 text-white placeholder-zinc-600"
              />
            </div>

            {/* Logs List Container */}
            <div className="space-y-3.5 flex-1 overflow-y-auto max-h-[350px] pr-1">
              {filteredLogs.length === 0 ? (
                <p className="text-center text-xs text-zinc-600 font-bold-readable py-16">Log yoxdur.</p>
              ) : (
                filteredLogs.map((log) => (
                  <div key={log.id} className="p-3 bg-zinc-950/40 border border-zinc-900 rounded-xl space-y-1">
                    <div className="flex justify-between items-start">
                      <span className="text-[10px] font-bold-readable px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-purple-400">
                        {log.action}
                      </span>
                      <span className="text-[8px] text-zinc-500 font-bold-readable shrink-0 mt-0.5">
                        {log.timestamp}
                      </span>
                    </div>
                    <p className="text-[11px] font-bold-readable text-zinc-300 leading-normal">{log.details}</p>
                  </div>
                ))
              )}
            </div>
          </GlassCard>
        </div>

      </div>

    </div>
  );
}
