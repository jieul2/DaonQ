"use client";

import React, { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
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
      <div className="flex items-center gap-4 border-b border-outline-variant">
        <button
          type="button"
          onClick={() => setSubTab("questions")}
          className={`pb-2.5 text-xs sm:text-sm border-b-2 -mb-px cursor-pointer transition-colors ${
            subTab === "questions"
              ? "border-primary text-primary font-semibold"
              : "border-transparent text-on-surface-variant hover:text-on-surface"
          }`}
        >
          문항 관리
        </button>

        <button
          type="button"
          onClick={() => setSubTab("access")}
          className={`pb-2.5 text-xs sm:text-sm border-b-2 -mb-px cursor-pointer transition-colors inline-flex items-center gap-1.5 ${
            subTab === "access"
              ? "border-primary text-primary font-semibold"
              : "border-transparent text-on-surface-variant hover:text-on-surface"
          }`}
        >
          <span>접근 권한</span>
          {pendingAccessCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-error text-on-error text-[11px] font-medium tabular-nums leading-none">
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
