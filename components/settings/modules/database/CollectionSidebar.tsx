"use client";

import { Database, Loader2, Search, X } from "lucide-react";
import { KNOWN_COLLECTIONS } from "./collectionMetadata";
import {
  CATEGORY_FILTER_TABS,
  type CollectionCategoryFilter,
  type CollectionSummary,
} from "./types";

interface CollectionSidebarProps {
  collections: CollectionSummary[];
  selectedCollection: string;
  categoryFilter: CollectionCategoryFilter;
  collectionSearch: string;
  isLoadingCollections: boolean;
  onSelectCollection: (name: string) => void;
  onCategoryFilterChange: (category: CollectionCategoryFilter) => void;
  onCollectionSearchChange: (value: string) => void;
}

export function CollectionSidebar({
  collections,
  selectedCollection,
  categoryFilter,
  collectionSearch,
  isLoadingCollections,
  onSelectCollection,
  onCategoryFilterChange,
  onCollectionSearchChange,
}: CollectionSidebarProps) {
  return (
    <div className="lg:col-span-4 lg:pr-4 lg:border-r lg:border-outline-variant space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="ui-card-title text-on-surface">컬렉션 목록</h3>
        <span className="ui-caption text-on-surface-variant tabular-nums">
          {collections.length}개
        </span>
      </div>

      <div className="relative">
        <Search
          size={14}
          className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
        />
        <input
          type="text"
          value={collectionSearch}
          onChange={(e) => onCollectionSearchChange(e.target.value)}
          placeholder="컬렉션 검색..."
          className="w-full pl-8 pr-7 py-1.5 text-xs rounded-md bg-surface-container-lowest border border-outline-variant focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 text-on-surface placeholder:text-on-surface-variant"
        />
        {collectionSearch && (
          <button
            type="button"
            onClick={() => onCollectionSearchChange("")}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface cursor-pointer"
            aria-label="검색어 지우기"
          >
            <X size={13} />
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1 border-b border-outline-variant pb-2">
        {CATEGORY_FILTER_TABS.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => onCategoryFilterChange(cat.id)}
            className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
              categoryFilter === cat.id
                ? "bg-primary text-on-primary"
                : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      <div className="divide-y divide-outline-variant/60 max-h-[600px] overflow-y-auto border-b border-outline-variant/60">
        {isLoadingCollections ? (
          <div className="py-10 flex flex-col items-center justify-center gap-2 text-on-surface-variant">
            <Loader2 size={20} className="animate-spin text-primary" />
            <span className="ui-caption">불러오는 중...</span>
          </div>
        ) : collections.length === 0 ? (
          <div className="py-10 text-center text-on-surface-variant ui-caption">
            일치하는 컬렉션이 없습니다.
          </div>
        ) : (
          collections.map((col) => {
            const meta = KNOWN_COLLECTIONS[col.name];
            const IconComponent = meta?.icon || Database;
            const isSelected = selectedCollection === col.name;

            return (
              <button
                key={col.name}
                type="button"
                onClick={() => onSelectCollection(col.name)}
                className={`w-full text-left px-2.5 py-2.5 transition-colors flex items-center justify-between gap-2.5 cursor-pointer ${
                  isSelected
                    ? "bg-primary/8 text-on-surface"
                    : "hover:bg-surface-container-low/70 text-on-surface"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <IconComponent
                    size={14}
                    className={`shrink-0 ${isSelected ? "text-primary" : "text-on-surface-variant"}`}
                  />
                  <div className="min-w-0 truncate">
                    <div
                      className={`text-xs truncate ${
                        isSelected ? "font-semibold text-primary" : "font-medium text-on-surface"
                      }`}
                    >
                      {meta?.label || col.name}
                    </div>
                    <div className="text-[11px] text-on-surface-variant font-mono truncate">
                      {col.name}
                    </div>
                  </div>
                </div>

                <span
                  className={`text-[11px] shrink-0 tabular-nums ${
                    isSelected ? "text-primary font-semibold" : "text-on-surface-variant"
                  }`}
                >
                  {col.count.toLocaleString()}
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
