"use client";

import { Database, Layers, Loader2, Search, X } from "lucide-react";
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
    <div className="lg:col-span-4 bg-surface-container-lowest border border-outline-variant rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Layers size={18} className="text-primary" />
          <h2 className="ui-section-title text-on-surface">스키마 컬렉션 목록</h2>
        </div>
        <span className="ui-badge bg-surface-container-high text-on-surface-variant px-2 py-0.5 rounded-md">
          {collections.length}개
        </span>
      </div>

      <div className="relative">
        <Search
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
        />
        <input
          type="text"
          value={collectionSearch}
          onChange={(e) => onCollectionSearchChange(e.target.value)}
          placeholder="컬렉션명, 한국어 라벨 검색..."
          className="w-full pl-9 pr-8 py-2 text-sm rounded-xl bg-surface-container-low border border-outline-variant focus:outline-none focus:ring-2 focus:ring-primary text-on-surface placeholder:text-on-surface-variant/60"
        />
        {collectionSearch && (
          <button
            type="button"
            onClick={() => onCollectionSearchChange("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
          >
            <X size={14} />
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {CATEGORY_FILTER_TABS.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => onCategoryFilterChange(cat.id)}
            className={`ui-badge px-2.5 py-1 rounded-lg transition-all ${
              categoryFilter === cat.id
                ? "bg-primary text-on-primary font-semibold"
                : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      <div className="space-y-1.5 max-h-[640px] overflow-y-auto pr-1">
        {isLoadingCollections ? (
          <div className="py-12 flex flex-col items-center justify-center gap-2 text-on-surface-variant">
            <Loader2 size={24} className="animate-spin text-primary" />
            <span className="ui-caption">컬렉션 인덱스 탐색 중...</span>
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
                className={`w-full text-left p-3 rounded-xl transition-all border flex items-center justify-between gap-3 ${
                  isSelected
                    ? "bg-primary/10 border-primary text-on-surface ring-1 ring-primary shadow-xs"
                    : "bg-surface-container-low/70 border-outline-variant/60 hover:bg-surface-container hover:border-outline-variant text-on-surface"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      isSelected
                        ? "bg-primary text-on-primary"
                        : "bg-surface-container-high text-on-surface-variant"
                    }`}
                  >
                    <IconComponent size={16} />
                  </div>
                  <div className="min-w-0 truncate">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-sm truncate">
                        {meta?.label || col.name}
                      </span>
                    </div>
                    <div className="text-xs text-on-surface-variant font-mono truncate">
                      {col.name}
                    </div>
                  </div>
                </div>

                <span
                  className={`ui-badge px-2 py-0.5 rounded-full shrink-0 tabular-nums ${
                    isSelected
                      ? "bg-primary text-on-primary font-bold"
                      : "bg-surface-container-high text-on-surface-variant"
                  }`}
                >
                  {col.count.toLocaleString()}건
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
