"use client";

import React, { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Database, Shield } from "lucide-react";
import AdminQuestionsPage from "@/app/admin/questions/page";
import { AdminQuestionAccessPanel } from "@/components/admin/questions/access/AdminQuestionAccessPanel";

export function AdminQuestionsModule() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") === "access" ? "access" : "questions";
  const [subTab, setSubTab] = useState<"questions" | "access">(initialTab);
  const [pendingAccessCount, setPendingAccessCount] = useState(0);

  useEffect(() => {
    let ignore = false;
    async function loadCount() {
      try {
        const res = await fetch("/api/questions/access?mode=admin&countOnly=true", {
          cache: "no-store",
        });
        if (res.ok && !ignore) {
          const data = await res.json();
          if (typeof data.pendingCount === "number") {
            setPendingAccessCount(data.pendingCount);
          }
        }
      } catch {}
    }
    loadCount();
    window.addEventListener("daonq:question-access-updated", loadCount);
    return () => {
      ignore = true;
      window.removeEventListener("daonq:question-access-updated", loadCount);
    };
  }, []);

  return (
    <div className="w-full space-y-4">
      <div className="flex items-center gap-1.5 bg-surface-container-lowest border border-outline-variant rounded-xl p-1.5">
        <button
          type="button"
          onClick={() => setSubTab("questions")}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
            subTab === "questions"
              ? "bg-primary text-on-primary"
              : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
          }`}
        >
          <Database size={13} />
          <span>문항 관리</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab("access")}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
            subTab === "access"
              ? "bg-primary text-on-primary"
              : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
          }`}
        >
          <Shield size={13} />
          <span>접근 권한 관리</span>
          {pendingAccessCount > 0 && (
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold tabular-nums ${
                subTab === "access"
                  ? "bg-on-primary/20 text-on-primary"
                  : "bg-error text-on-error"
              }`}
            >
              {pendingAccessCount}
            </span>
          )}
        </button>
      </div>

      {subTab === "questions" ? (
        <AdminQuestionsPage />
      ) : (
        <AdminQuestionAccessPanel onPendingCountChange={setPendingAccessCount} />
      )}
    </div>
  );
}
