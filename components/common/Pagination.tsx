"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  className?: string;
}

function getPageNumbers(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | "ellipsis"> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push("ellipsis");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

export function Pagination({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  className = "",
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems === 0 || totalPages <= 1) return null;

  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const from = (safePage - 1) * pageSize + 1;
  const to = Math.min(totalItems, safePage * pageSize);
  const pageNumbers = getPageNumbers(safePage, totalPages);

  return (
    <nav
      aria-label="페이지 이동"
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-3 text-xs text-on-surface-variant ${className}`}
    >
      <span className="tabular-nums">
        전체 {totalItems.toLocaleString()}건 중 {from.toLocaleString()}–{to.toLocaleString()}
      </span>

      <div className="flex items-center gap-1 self-start sm:self-auto">
        <button
          type="button"
          onClick={() => onPageChange(safePage - 1)}
          disabled={safePage <= 1}
          aria-label="이전 페이지"
          className="inline-flex items-center gap-0.5 px-2 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer text-on-surface transition-colors"
        >
          <ChevronLeft size={13} />
          <span className="hidden sm:inline">이전</span>
        </button>

        {pageNumbers.map((item, idx) =>
          item === "ellipsis" ? (
            <span key={`e-${idx}`} className="px-1.5 text-on-surface-variant select-none">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              aria-current={item === safePage ? "page" : undefined}
              className={`min-w-7 h-7 px-2 rounded-md text-xs tabular-nums transition-colors cursor-pointer ${
                item === safePage
                  ? "bg-primary text-on-primary font-semibold"
                  : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low"
              }`}
            >
              {item}
            </button>
          )
        )}

        <button
          type="button"
          onClick={() => onPageChange(safePage + 1)}
          disabled={safePage >= totalPages}
          aria-label="다음 페이지"
          className="inline-flex items-center gap-0.5 px-2 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer text-on-surface transition-colors"
        >
          <span className="hidden sm:inline">다음</span>
          <ChevronRight size={13} />
        </button>
      </div>
    </nav>
  );
}
