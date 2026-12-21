"use client";

import { Search, X, ShieldCheck } from "lucide-react";
import { GoogleIcon, KakaoIcon } from "../../common/AuthIcons";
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
  return (
    <div className="space-y-2.5">
      <div className="relative">
        <Search
          size={14}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
        />
        <input
          type="text"
          placeholder="이메일, 이름, 또는 인증방식(Google, Kakao)으로 사용자 검색..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full bg-surface-container-low pl-9 pr-9 py-2 rounded-md border border-outline-variant ui-body text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary transition-all"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            aria-label="검색어 지우기"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface p-0.5 cursor-pointer"
          >
            <X size={13} />
          </button>
        )}
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        <button
          type="button"
          onClick={() => onFilterChange("all")}
          className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border ${
            activeFilter === "all"
              ? "bg-surface-container-high border-outline-variant text-on-surface"
              : "bg-surface-container-low border-outline-variant/60 text-on-surface-variant hover:bg-surface-container"
          }`}
        >
          <span>전체</span>
          <span className="font-mono text-[11px] opacity-80">{stats.total}</span>
        </button>

        <button
          type="button"
          onClick={() => onFilterChange("google")}
          className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border ${
            activeFilter === "google"
              ? "bg-primary/15 border-primary/40 text-primary"
              : "bg-surface-container-low border-outline-variant/60 text-on-surface-variant hover:bg-surface-container"
          }`}
        >
          <GoogleIcon className="w-3.5 h-3.5" />
          <span>Google</span>
          <span className="font-mono text-[11px] opacity-80">{stats.google}</span>
        </button>

        <button
          type="button"
          onClick={() => onFilterChange("kakao")}
          className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border ${
            activeFilter === "kakao"
              ? "bg-[#FEE500]/25 border-[#FEE500]/50 text-[#855900] dark:text-[#FEE500]"
              : "bg-surface-container-low border-outline-variant/60 text-on-surface-variant hover:bg-surface-container"
          }`}
        >
          <KakaoIcon className="w-3.5 h-3.5 text-[#3C1E1E] dark:text-[#FEE500]" />
          <span>Kakao</span>
          <span className="font-mono text-[11px] opacity-80">{stats.kakao}</span>
        </button>

        <button
          type="button"
          onClick={() => onFilterChange("admin")}
          className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border ${
            activeFilter === "admin"
              ? "bg-primary/15 border-primary/40 text-primary"
              : "bg-surface-container-low border-outline-variant/60 text-on-surface-variant hover:bg-surface-container"
          }`}
        >
          <ShieldCheck size={13} className="text-primary" />
          <span>관리자</span>
          <span className="font-mono text-[11px] opacity-80">{stats.admin}</span>
        </button>
      </div>
    </div>
  );
}
