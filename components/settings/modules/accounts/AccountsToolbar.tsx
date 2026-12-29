"use client";

import { Search, X } from "lucide-react";
import type { AccountFilter, AccountStats } from "./types";

interface AccountsToolbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  activeFilter: AccountFilter;
  onFilterChange: (filter: AccountFilter) => void;
  stats: AccountStats;
}

export function AccountsToolbar({
  searchQuery,
  onSearchChange,
  activeFilter,
  onFilterChange,
  stats,
}: AccountsToolbarProps) {
  const tabs: ReadonlyArray<{ id: AccountFilter; label: string; count: number }> = [
    { id: "all", label: "전체", count: stats.total },
    { id: "google", label: "Google", count: stats.google },
    { id: "kakao", label: "카카오", count: stats.kakao },
    { id: "admin", label: "관리자", count: stats.admin },
  ];

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-outline-variant">
      <div className="flex items-center gap-4 overflow-x-auto no-scrollbar scrollbar-none shrink-0">
        {tabs.map((tab) => {
          const active = activeFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onFilterChange(tab.id)}
              className={`pb-2 text-xs border-b-2 -mb-px transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap ${
                active
                  ? "border-primary text-primary font-semibold"
                  : "border-transparent text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <span>{tab.label}</span>
              <span className="text-[11px] tabular-nums opacity-75">{tab.count}</span>
            </button>
          );
        })}
      </div>

      <div className="relative pb-2 sm:pb-1.5 w-full sm:w-60 shrink-0">
        <Search
          size={13}
          className="absolute left-2.5 top-[15px] sm:top-[13px] -translate-y-1/2 text-on-surface-variant pointer-events-none"
        />
        <input
          type="text"
          placeholder="이름·이메일 검색"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          aria-label="계정 검색"
          className="w-full bg-surface-container-lowest pl-8 pr-7 py-1.5 rounded-md border border-outline-variant text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            aria-label="검색어 지우기"
            className="absolute right-2 top-[15px] sm:top-[13px] -translate-y-1/2 text-on-surface-variant hover:text-on-surface cursor-pointer"
          >
            <X size={12} />
          </button>
        )}
      </div>
    </div>
  );
}
