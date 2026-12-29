"use client";

import React, { useMemo, useState } from "react";
import { PenTool, Plus, Search, Trash2, X } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Pagination } from "@/components/common/Pagination";
import { SavedDrawingMeta, BG_PATTERNS } from "./types";

interface DrawingGalleryProps {
  savedList: SavedDrawingMeta[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelectDrawing: (id: string) => void;
  onNewDrawing: () => void;
  onDeleteDrawing: (e: React.MouseEvent, id: string) => void;
}

const PAGE_SIZE = 10;

export function DrawingGallery({
  savedList,
  searchQuery,
  onSearchChange,
  onSelectDrawing,
  onNewDrawing,
  onDeleteDrawing,
}: DrawingGalleryProps) {
  const [currentPage, setCurrentPage] = useState(1);

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return savedList;
    return savedList.filter((item) => item.title.toLowerCase().includes(q));
  }, [savedList, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedList = useMemo(
    () => filteredList.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredList, safePage]
  );

  const handleSearch = (value: string) => {
    onSearchChange(value);
    setCurrentPage(1);
  };

  return (
    <div className="w-full space-y-4 pb-12 select-none">
      <PageHeader
        title="스케치 그림판"
        badge={`${filteredList.length}개`}
        actions={
          <>
            <div className="relative w-44 sm:w-56 shrink-0">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
              />
              <input
                type="text"
                placeholder="제목 검색"
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                aria-label="스케치 제목 검색"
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
              onClick={onNewDrawing}
              className="ui-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 transition-opacity cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Plus size={14} />
              <span>새 스케치</span>
            </button>
          </>
        }
      />

      {filteredList.length === 0 ? (
        <div className="rounded-lg border border-dashed border-outline-variant bg-surface-container-lowest px-6 py-16 text-center space-y-2">
          <p className="text-sm font-medium text-on-surface">
            {searchQuery.trim() ? "검색 결과가 없습니다." : "저장된 스케치가 없습니다."}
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
              onClick={onNewDrawing}
              className="ui-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer"
            >
              <Plus size={14} />
              <span>첫 스케치 만들기</span>
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-lg border border-outline-variant bg-surface-container-lowest divide-y divide-outline-variant overflow-hidden">
          {pagedList.map((item) => {
            const patternLabel =
              BG_PATTERNS.find((p) => p.id === item.backgroundPattern)?.label || "클린 화이트";
            return (
              <div
                key={item._id}
                onClick={() => onSelectDrawing(item._id)}
                className="group flex items-center gap-3.5 px-4 py-3 hover:bg-surface-container-low transition-colors cursor-pointer"
              >
                <div className="w-20 h-12 rounded-md border border-outline-variant bg-white overflow-hidden flex items-center justify-center shrink-0">
                  {item.thumbnail ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.thumbnail}
                      alt={item.title}
                      className="w-full h-full object-contain p-0.5"
                    />
                  ) : (
                    <PenTool size={16} className="text-on-surface-variant/45" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-medium text-on-surface group-hover:text-primary truncate transition-colors">
                    {item.title}
                  </h3>
                  <div className="flex items-center gap-2 mt-0.5 text-xs text-on-surface-variant flex-wrap">
                    <span className="px-1.5 py-0.5 rounded bg-surface-container text-[11px]">
                      {patternLabel}
                    </span>
                    <span className="tabular-nums">요소 {item.elementCount || 0}개</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="hidden sm:inline text-xs text-on-surface-variant tabular-nums">
                    {new Date(item.updatedAt).toLocaleDateString("ko-KR")}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => onDeleteDrawing(e, item._id)}
                    className="p-1.5 rounded-md text-on-surface-variant hover:text-error hover:bg-error/10 transition-colors cursor-pointer"
                    title="스케치 삭제"
                    aria-label="스케치 삭제"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Pagination
        currentPage={safePage}
        totalItems={filteredList.length}
        pageSize={PAGE_SIZE}
        onPageChange={setCurrentPage}
      />
    </div>
  );
}
