"use client";

import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { getPageNumbers } from "./types";

interface QuestionsPaginationProps {
  totalCount: number;
  currentPage: number;
  totalPages: number;
  pageSize: number;
  isLoading: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

export function QuestionsPagination({
  totalCount,
  currentPage,
  totalPages,
  pageSize,
  isLoading,
  onPageChange,
  onPageSizeChange,
}: QuestionsPaginationProps) {
  const startItem = totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalCount);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 pt-3 border-t border-outline-variant text-xs mt-auto">
      <div className="flex items-center gap-2 text-on-surface-variant">
        <span className="text-[11px]">
          전체 <strong className="text-on-surface font-medium">{totalCount.toLocaleString()}</strong>개 중{" "}
          <strong className="text-on-surface font-medium">
            {startItem} ~ {endItem}
          </strong>
          번째 문항 ({currentPage} / {totalPages} 페이지)
        </span>
        <select
          value={pageSize}
          onChange={(e) => onPageSizeChange(Number(e.target.value))}
          className="bg-surface-container-low border border-outline-variant rounded-md px-2 py-0.5 text-xs text-on-surface cursor-pointer font-medium"
        >
          <option value={20}>20개씩</option>
          <option value={50}>50개씩</option>
          <option value={100}>100개씩</option>
        </select>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={currentPage <= 1 || isLoading}
          className="p-1.5 rounded-md border border-outline-variant text-on-surface-variant hover:bg-surface-container-low disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
          title="첫 페이지"
        >
          <ChevronsLeft size={14} />
        </button>
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage <= 1 || isLoading}
          className="p-1.5 rounded-md border border-outline-variant text-on-surface-variant hover:bg-surface-container-low disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
          title="이전 페이지"
        >
          <ChevronLeft size={14} />
        </button>

        {getPageNumbers(currentPage, totalPages).map((p, idx) =>
          p === "..." ? (
            <span key={`dots-${idx}`} className="px-1 py-0.5 text-on-surface-variant text-xs">
              ...
            </span>
          ) : (
            <button
              key={`page-${p}`}
              type="button"
              onClick={() => onPageChange(Number(p))}
              disabled={isLoading}
              className={`min-w-[28px] h-7 px-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                currentPage === p
                  ? "bg-primary text-on-primary font-bold"
                  : "border border-outline-variant text-on-surface hover:bg-surface-container-low bg-surface-container-low"
              }`}
            >
              {p}
            </button>
          ),
        )}

        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage >= totalPages || isLoading}
          className="p-1.5 rounded-md border border-outline-variant text-on-surface-variant hover:bg-surface-container-low disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
          title="다음 페이지"
        >
          <ChevronRight size={14} />
        </button>
        <button
          type="button"
          onClick={() => onPageChange(totalPages)}
          disabled={currentPage >= totalPages || isLoading}
          className="p-1.5 rounded-md border border-outline-variant text-on-surface-variant hover:bg-surface-container-low disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
          title="마지막 페이지"
        >
          <ChevronsRight size={14} />
        </button>
      </div>
    </div>
  );
}
