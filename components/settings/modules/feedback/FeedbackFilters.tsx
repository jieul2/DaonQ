"use client";

import { Archive, Filter, Inbox, Search } from "lucide-react";
import type { FeedbackCounts } from "./types";

interface FeedbackFiltersProps {
  activeTab: "active" | "completed" | "all";
  statusFilter: string;
  typeFilter: string;
  searchQuery: string;
  counts: FeedbackCounts;
  onChangeTab: (tab: "active" | "completed" | "all") => void;
  onChangeStatus: (status: string) => void;
  onChangeType: (type: string) => void;
  onChangeSearch: (query: string) => void;
}

export function FeedbackFilters({
  activeTab,
  statusFilter,
  typeFilter,
  searchQuery,
  counts,
  onChangeTab,
  onChangeStatus,
  onChangeType,
  onChangeSearch,
}: FeedbackFiltersProps) {
  const statusOptions =
    activeTab === "active"
      ? [
          { id: "ALL", label: `전체 (${counts.activeCount})` },
          { id: "pending", label: `대기중 (${counts.pendingCount})` },
          { id: "in_progress", label: `처리중 (${counts.inProgressCount})` },
        ]
      : activeTab === "completed"
      ? [
          { id: "ALL", label: `전체 보관 (${counts.completedCount})` },
          { id: "resolved", label: `해결 완료 (${counts.resolvedCount})` },
          { id: "dismissed", label: "제외됨" },
        ]
      : [
          { id: "ALL", label: "전체" },
          { id: "pending", label: "대기중" },
          { id: "in_progress", label: "처리중" },
          { id: "resolved", label: "해결됨" },
          { id: "dismissed", label: "제외됨" },
        ];

  const typeOptions = [
    { id: "ALL", label: "전체" },
    { id: "report", label: "문제 오류 신고" },
    { id: "bug", label: "버그" },
    { id: "feature", label: "기능제안" },
    { id: "inquiry", label: "문의" },
    { id: "feedback", label: "피드백" },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface-container-lowest border border-outline-variant rounded-xl p-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => onChangeTab("active")}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === "active"
                ? "bg-primary text-on-primary"
                : "bg-surface-container text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
            }`}
          >
            <Inbox size={15} />
            <span>피드백 접수함</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold tabular-nums ${
                activeTab === "active"
                  ? "bg-white/20 text-white"
                  : "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25"
              }`}
            >
              {counts.activeCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onChangeTab("completed")}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === "completed"
                ? "bg-emerald-600 text-white"
                : "bg-surface-container text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
            }`}
          >
            <Archive size={15} />
            <span>완료 보관함</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold tabular-nums ${
                activeTab === "completed"
                  ? "bg-white/20 text-white"
                  : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25"
              }`}
            >
              {counts.completedCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onChangeTab("all")}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === "all"
                ? "bg-surface-container-highest text-on-surface font-bold border border-outline-variant"
                : "text-on-surface-variant hover:bg-surface-container"
            }`}
          >
            <span>전체 내역</span>
            <span className="text-[11px] font-mono opacity-70 tabular-nums">({counts.allCount})</span>
          </button>
        </div>

        <div className="relative min-w-[200px] sm:w-60">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none" />
          <input
            type="text"
            placeholder="제목, 내용, 작성자 검색..."
            value={searchQuery}
            onChange={(e) => onChangeSearch(e.target.value)}
            className="w-full bg-surface-container-low border border-outline-variant rounded-lg pl-8 pr-3 py-1.5 text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-hidden focus:border-primary"
          />
        </div>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="ui-caption text-on-surface-variant font-semibold mr-1 flex items-center gap-1">
            <Filter size={12} />
            상태:
          </span>
          {statusOptions.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onChangeStatus(s.id)}
              className={`px-2.5 py-1 rounded-md text-xs transition-colors cursor-pointer ${
                statusFilter === s.id
                  ? activeTab === "completed"
                    ? "bg-emerald-600 text-white font-semibold"
                    : "bg-primary text-on-primary font-semibold"
                  : "bg-surface-container text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="ui-caption text-on-surface-variant font-semibold mr-1">유형:</span>
          {typeOptions.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onChangeType(t.id)}
              className={`px-2.5 py-1 rounded-md text-xs transition-colors cursor-pointer ${
                typeFilter === t.id
                  ? "bg-primary text-on-primary font-semibold"
                  : "bg-surface-container text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
