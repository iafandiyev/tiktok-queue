import React from "react";
import { cn } from "@/lib/utils";
import { QueueItem } from "@/lib/types";

interface StatusBadgeProps {
  status: QueueItem["status"];
  className?: string;
}

export default function StatusBadge({ status, className }: StatusBadgeProps) {
  const styles = {
    Gözləyir: {
      bg: "bg-orange-500/10 text-orange-400 border-orange-500/30",
      dot: "bg-orange-400 pulse-orange",
      text: "Gözləyir"
    },
    İşlənir: {
      bg: "bg-cyan-500/10 text-cyan-400 border-cyan-500/30",
      dot: "bg-cyan-400 pulse-cyan",
      text: "İşlənir"
    },
    Tamamlandı: {
      bg: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
      dot: "bg-emerald-400 pulse-emerald",
      text: "Tamamlandı"
    }
  };

  const current = styles[status] || styles["Gözləyir"];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold-readable border shadow-sm",
        current.bg,
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", current.dot)} />
      {current.text}
    </span>
  );
}
