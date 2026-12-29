"use client";

import { Search, X } from "lucide-react";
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
          { id: "ALL", label: "상태 전체" },
          { id: "pending", label: `대기 (${counts.pendingCount})` },
          { id: "in_progress", label: `처리 중 (${counts.inProgressCount})` },
        ]
      : activeTab === "completed"
      ? [
          { id: "ALL", label: "상태 전체" },
          { id: "resolved", label: `해결 (${counts.resolvedCount})` },
          { id: "dismissed", label: "제외" },
        ]
      : [
          { id: "ALL", label: "상태 전체" },
          { id: "pending", label: "대기" },
          { id: "in_progress", label: "처리 중" },
          { id: "resolved", label: "해결" },
          { id: "dismissed", label: "제외" },
        ];

  return (
    <div className="space-y-2.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-outline-variant">
        <div className="flex items-center gap-4 overflow-x-auto no-scrollbar scrollbar-none shrink-0">
          <button
            type="button"
            onClick={() => onChangeTab("active")}
            className={`pb-2 text-xs sm:text-sm border-b-2 -mb-px cursor-pointer inline-flex items-center gap-1 whitespace-nowrap ${
              activeTab === "active"
                ? "border-primary text-primary font-semibold"
                : "border-transparent text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <span>접수함</span>
            <span className="text-[11px] tabular-nums opacity-75">{counts.activeCount}</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeTab("completed")}
            className={`pb-2 text-xs sm:text-sm border-b-2 -mb-px cursor-pointer inline-flex items-center gap-1 whitespace-nowrap ${
              activeTab === "completed"
                ? "border-primary text-primary font-semibold"
                : "border-transparent text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <span>완료 보관함</span>
            <span className="text-[11px] tabular-nums opacity-75">{counts.completedCount}</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeTab("all")}
            className={`pb-2 text-xs sm:text-sm border-b-2 -mb-px cursor-pointer inline-flex items-center gap-1 whitespace-nowrap ${
              activeTab === "all"
                ? "border-primary text-primary font-semibold"
                : "border-transparent text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <span>전체</span>
            <span className="text-[11px] tabular-nums opacity-75">{counts.allCount}</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 pb-2 sm:pb-1.5 flex-wrap sm:flex-nowrap">
          <select
            value={statusFilter}
            onChange={(e) => onChangeStatus(e.target.value)}
            aria-label="상태 필터"
            className="px-2 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest text-xs text-on-surface focus:outline-none focus:border-primary cursor-pointer"
          >
            {statusOptions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => onChangeType(e.target.value)}
            aria-label="유형 필터"
            className="px-2 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest text-xs text-on-surface focus:outline-none focus:border-primary cursor-pointer"
          >
            <option value="ALL">유형 전체</option>
            <option value="report">문항 신고</option>
            <option value="bug">버그</option>
            <option value="feature">기능 제안</option>
            <option value="inquiry">문의</option>
            <option value="feedback">피드백</option>
          </select>

          <div className="relative flex-1 sm:w-48 sm:flex-initial">
            <Search
              size={13}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
            />
            <input
              type="text"
              placeholder="검색"
              value={searchQuery}
              onChange={(e) => onChangeSearch(e.target.value)}
              aria-label="피드백 검색"
              className="w-full bg-surface-container-lowest border border-outline-variant rounded-md pl-8 pr-6 py-1.5 text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onChangeSearch("")}
                aria-label="검색어 지우기"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
