"use client";

import React from "react";
import { useMounted } from "@/lib/hooks/useMounted";

export type SaveStatus = "idle" | "saving" | "saved" | "error";

interface SaveStatusIndicatorProps {
  status?: SaveStatus;
  savedAt?: string | Date | null;
  className?: string;
}

export function SaveStatusIndicator({
  status = "saved",
  savedAt,
  className = "",
}: SaveStatusIndicatorProps) {
  const mounted = useMounted();

  const formattedTime = React.useMemo(() => {
    if (!mounted) return "";
    if (!savedAt) {
      const now = new Date();
      return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    }
    if (typeof savedAt === "string") {
      if (/^\d{2}:\d{2}$/.test(savedAt)) return savedAt;
      const d = new Date(savedAt);
      if (!Number.isNaN(d.getTime())) {
        return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
      }
      return savedAt;
    }
    return `${String(savedAt.getHours()).padStart(2, "0")}:${String(savedAt.getMinutes()).padStart(2, "0")}`;
  }, [mounted, savedAt]);

  const baseClasses = `inline-flex items-center gap-1.5 text-xs px-1 py-0.5 select-none shrink-0 whitespace-nowrap tabular-nums ${className}`;

  if (status === "saving") {
    return (
      <div className={`${baseClasses} text-on-surface-variant`} title="저장 중">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
        <span>저장 중</span>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className={`${baseClasses} text-error`} title="저장 실패">
        <span className="w-1.5 h-1.5 rounded-full bg-error shrink-0" />
        <span>저장 실패</span>
      </div>
    );
  }

  return (
    <div
      className={`${baseClasses} text-on-surface-variant`}
      title={formattedTime ? `저장됨 ${formattedTime}` : "저장됨"}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
      <span>{formattedTime ? `저장됨 ${formattedTime}` : "저장됨"}</span>
    </div>
  );
}
