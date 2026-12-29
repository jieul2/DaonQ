"use client";

import React from "react";
import { Search, X } from "lucide-react";
import type { BacklogItem } from "@/lib/roadmapTypes";
import { PRIORITY_OPTIONS } from "./types";

interface BacklogFilterBarProps {
  allTags: string[];
  selectedTag: string | null;
  onSelectTag: (tag: string | null) => void;
  selectedPriority: BacklogItem["priority"] | "all";
  onSelectPriority: (p: BacklogItem["priority"] | "all") => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

export function BacklogFilterBar({
  allTags,
  selectedTag,
  onSelectTag,
  selectedPriority,
  onSelectPriority,
  searchQuery,
  onSearchChange,
}: BacklogFilterBarProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scrollbar-none flex-nowrap">
        <select
          value={selectedPriority}
          onChange={(e) =>
            onSelectPriority(e.target.value as BacklogItem["priority"] | "all")
          }
          aria-label="우선순위 필터"
          className="px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest text-xs text-on-surface focus:outline-none focus:border-primary cursor-pointer shrink-0"
        >
          <option value="all">우선순위 전체</option>
          {PRIORITY_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </select>

        {allTags.length > 0 && (
          <>
            <button
              type="button"
              onClick={() => onSelectTag(null)}
              className={`px-2.5 py-1 rounded-md text-xs transition-colors cursor-pointer shrink-0 ${
                selectedTag === null
                  ? "bg-primary/10 text-primary font-medium"
                  : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low"
              }`}
            >
              전체 태그
            </button>
            {allTags.slice(0, 8).map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onSelectTag(tag === selectedTag ? null : tag)}
                className={`px-2.5 py-1 rounded-md text-xs transition-colors cursor-pointer shrink-0 ${
                  selectedTag === tag
                    ? "bg-primary/10 text-primary font-medium"
                    : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low"
                }`}
              >
                #{tag}
              </button>
            ))}
          </>
        )}
      </div>

      <div className="relative w-full sm:w-56 shrink-0">
        <Search
          size={13}
          className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
        />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="제목·설명·태그 검색"
          aria-label="백로그 검색"
          className="w-full pl-8 pr-7 py-1.5 bg-surface-container-lowest border border-outline-variant rounded-md text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            aria-label="검색어 지우기"
            className="absolute right-2 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface cursor-pointer"
          >
            <X size={12} />
          </button>
        )}
      </div>
    </div>
  );
}
