"use client";

import React, { useMemo, useState } from "react";
import { Plus, Search, Trash2, X } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Pagination } from "@/components/common/Pagination";
import { MindmapItem } from "./types";

interface MindmapGalleryProps {
  mindmaps: MindmapItem[];
  searchQuery: string;
  onChangeSearchQuery: (value: string) => void;
  onOpenCreateModal: () => void;
  onSelectMindmap: (item: MindmapItem) => void;
  onDeleteMindmap: (e: React.MouseEvent, mapId: string) => void;
}

const PAGE_SIZE = 10;

function MindmapThumbnail({ branchCount }: { branchCount: number }) {
  const dots = Math.min(Math.max(branchCount, 2), 4);
  const ys = dots === 2 ? [12, 28] : dots === 3 ? [9, 20, 31] : [7, 16, 24, 33];
  return (
    <div
      aria-hidden="true"
      className="w-16 h-11 rounded-md border border-outline-variant bg-surface-container-low flex items-center justify-center shrink-0"
    >
      <svg width="52" height="36" viewBox="0 0 56 40" fill="none">
        {ys.map((y, idx) => (
          <g key={idx}>
            <path
              d={`M20 20 C 28 20, 30 ${y}, 39 ${y}`}
              stroke="currentColor"
              strokeWidth="1.5"
              className="text-outline-variant"
            />
            <rect
              x="39"
              y={y - 3}
              width="13"
              height="6"
              rx="2"
              className="fill-primary/20 stroke-primary/60"
              strokeWidth="1"
            />
          </g>
        ))}
        <rect
          x="4"
          y="14"
          width="16"
          height="12"
          rx="3"
          className="fill-primary"
        />
      </svg>
    </div>
  );
}

export function MindmapGallery({
  mindmaps,
  searchQuery,
  onChangeSearchQuery,
  onOpenCreateModal,
  onSelectMindmap,
  onDeleteMindmap,
}: MindmapGalleryProps) {
  const [currentPage, setCurrentPage] = useState(1);

  const filteredMindmaps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return mindmaps;
    return mindmaps.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        (m.rootNode && m.rootNode.toLowerCase().includes(q)) ||
        (m.branches && m.branches.some((b) => b.toLowerCase().includes(q)))
    );
  }, [mindmaps, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredMindmaps.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedMindmaps = useMemo(
    () => filteredMindmaps.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredMindmaps, safePage]
  );

  const handleSearch = (value: string) => {
    onChangeSearchQuery(value);
    setCurrentPage(1);
  };

  return (
    <div className="w-full space-y-4 pb-12 select-none">
      <PageHeader
        title="마인드맵"
        badge={`${filteredMindmaps.length}개`}
        actions={
          <>
            <div className="relative w-44 sm:w-56 shrink-0">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
              />
              <input
                type="text"
                placeholder="제목·가지 검색"
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                aria-label="마인드맵 제목 및 가지 검색"
                className="w-full bg-surface-container-lowest border border-outline-variant rounded-md pl-8 pr-7 py-1.5 text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => handleSearch("")}
                  aria-label="검색어 지우기"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface cursor-pointer"
                >
                  <X size={12} />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={onOpenCreateModal}
              className="ui-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 transition-opacity cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Plus size={14} />
              <span>새 마인드맵</span>
            </button>
          </>
        }
      />

      {filteredMindmaps.length === 0 ? (
        <div className="rounded-lg border border-dashed border-outline-variant bg-surface-container-lowest px-6 py-16 text-center space-y-2">
          <p className="text-sm font-medium text-on-surface">
            {searchQuery.trim() ? "검색 결과가 없습니다." : "등록된 마인드맵이 없습니다."}
          </p>
          {searchQuery.trim() ? (
            <button
              type="button"
              onClick={() => handleSearch("")}
              className="ui-button px-3 py-1.5 rounded-md border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low cursor-pointer"
            >
              검색 초기화
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenCreateModal}
              className="ui-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer"
            >
              <Plus size={14} />
              <span>첫 마인드맵 만들기</span>
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-lg border border-outline-variant bg-surface-container-lowest divide-y divide-outline-variant overflow-hidden">
          {pagedMindmaps.map((item) => (
            <div
              key={item.id}
              onClick={() => onSelectMindmap(item)}
              className="group flex items-center gap-3.5 px-4 py-3 hover:bg-surface-container-low transition-colors cursor-pointer"
            >
              <MindmapThumbnail branchCount={item.branches?.length || 0} />

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 min-w-0">
                  <h3 className="text-sm font-medium text-on-surface group-hover:text-primary truncate transition-colors">
                    {item.title}
                  </h3>
                  {item.rootNode && (
                    <span className="hidden md:inline text-xs text-on-surface-variant truncate">
                      · {item.rootNode}
                    </span>
                  )}
                </div>
                {Array.isArray(item.branches) && item.branches.length > 0 && (
                  <div className="flex items-center gap-1.5 mt-1 overflow-hidden">
                    {item.branches.slice(0, 3).map((branch, idx) => (
                      <span
                        key={idx}
                        className="text-[11px] px-1.5 py-0.5 rounded bg-surface-container text-on-surface-variant truncate max-w-[120px]"
                      >
                        {branch}
                      </span>
                    ))}
                    {item.branches.length > 3 && (
                      <span className="text-[11px] text-on-surface-variant tabular-nums shrink-0">
                        +{item.branches.length - 3}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="hidden sm:inline text-xs text-on-surface-variant tabular-nums">
                  노드 {item.nodeCount}개
                </span>
                <span className="hidden md:inline text-xs text-on-surface-variant tabular-nums">
                  {item.lastEdited}
                </span>
                <button
                  type="button"
                  onClick={(e) => onDeleteMindmap(e, item.id)}
                  className="p-1.5 rounded-md text-on-surface-variant hover:text-error hover:bg-error/10 transition-colors cursor-pointer"
                  title="마인드맵 삭제"
                  aria-label="마인드맵 삭제"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Pagination
        currentPage={safePage}
        totalItems={filteredMindmaps.length}
        pageSize={PAGE_SIZE}
        onPageChange={setCurrentPage}
      />
    </div>
  );
}
