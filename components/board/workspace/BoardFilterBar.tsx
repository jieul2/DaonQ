"use client";

import React from "react";
import { Search } from "lucide-react";

interface BoardFilterBarProps {
  categories: string[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  onSearchSubmit: (e: React.FormEvent) => void;
  sortOption: "latest" | "popular";
  onSortOptionChange: (sort: "latest" | "popular") => void;
}

export function BoardFilterBar({
  categories,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchQueryChange,
  onSearchSubmit,
  sortOption,
  onSortOptionChange,
}: BoardFilterBarProps) {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-outline-variant pb-0">
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar scrollbar-none flex-nowrap max-w-full">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => onSelectCategory(cat)}
            className={`px-3 py-2 border-b-2 -mb-px text-xs sm:text-sm cursor-pointer transition-colors shrink-0 whitespace-nowrap ${
              selectedCategory === cat
                ? "border-primary text-primary font-semibold"
                : "border-transparent text-on-surface-variant hover:text-on-surface"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2 pb-2 md:pb-1.5 shrink-0">
        <form onSubmit={onSearchSubmit} className="relative flex-1 sm:flex-initial">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            placeholder="검색"
            className="w-full sm:w-44 pl-8 pr-3 py-1.5 bg-surface-container-lowest border border-outline-variant rounded-md text-xs text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          />
        </form>

        <select
          value={sortOption}
          onChange={(e) => onSortOptionChange(e.target.value as "latest" | "popular")}
          aria-label="정렬 기준"
          className="px-2.5 py-1.5 bg-surface-container-lowest border border-outline-variant rounded-md text-xs text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 cursor-pointer shrink-0"
        >
          <option value="latest">최신순</option>
          <option value="popular">조회순</option>
        </select>
      </div>
    </div>
  );
}
