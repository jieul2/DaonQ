"use client";

import React, { useMemo, useState } from "react";
import { BookOpen, History, Loader2, Lock, Search, X } from "lucide-react";
import { signIn } from "next-auth/react";
import { Pagination } from "@/components/common/Pagination";
import { DiaryCard } from "./DiaryCard";
import type { DiaryContextMenuTarget, DiaryType } from "./types";
import { normalizeDiaryItems } from "./utils";

const DIARY_PAGE_SIZE = 10;

interface DiarySectionProps {
  isAuthenticated: boolean;
  isLoading: boolean;
  diaries: DiaryType[];
  expandedDiaryIds: Set<string>;
  onToggleExpand: (id: string) => void;
  onExportToNote: (diary: DiaryType) => void;
  onEditDiary: (diary: DiaryType) => void;
  onOpenWriteModal: () => void;
  onViewImage: (url: string) => void;
  onContextMenu: (e: React.MouseEvent, target: DiaryContextMenuTarget) => void;
}

export function DiarySection({
  isAuthenticated,
  isLoading,
  diaries,
  expandedDiaryIds,
  onToggleExpand,
  onExportToNote,
  onEditDiary,
  onOpenWriteModal,
  onViewImage,
  onContextMenu,
}: DiarySectionProps) {
  const [selectedYear, setSelectedYear] = useState<string>("all");
  const [selectedMonth, setSelectedMonth] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [lastYearTodayOnly, setLastYearTodayOnly] = useState(false);
  const [page, setPage] = useState(1);

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    diaries.forEach((d) => {
      const dt = new Date(d.createdAt);
      if (!Number.isNaN(dt.getTime())) years.add(String(dt.getFullYear()));
    });
    return Array.from(years).sort((a, b) => Number(b) - Number(a));
  }, [diaries]);

  const filteredDiaries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const today = new Date();
    const targetMonth = today.getMonth() + 1;
    const targetDay = today.getDate();

    return diaries.filter((d) => {
      const dt = new Date(d.createdAt);
      if (Number.isNaN(dt.getTime())) return false;
      const y = String(dt.getFullYear());
      const m = String(dt.getMonth() + 1).padStart(2, "0");

      if (lastYearTodayOnly) {
        return dt.getMonth() + 1 === targetMonth && dt.getDate() === targetDay && dt.getFullYear() < today.getFullYear();
      }
      if (selectedYear !== "all" && y !== selectedYear) return false;
      if (selectedMonth !== "all" && m !== selectedMonth) return false;

      if (q) {
        const items = normalizeDiaryItems(d);
        const hit = items.some(
          (it) =>
            it.title.toLowerCase().includes(q) ||
            (it.content || "").toLowerCase().includes(q)
        );
        if (!hit) return false;
      }
      return true;
    });
  }, [diaries, selectedYear, selectedMonth, searchQuery, lastYearTodayOnly]);

  const totalPages = Math.max(1, Math.ceil(filteredDiaries.length / DIARY_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedDiaries = filteredDiaries.slice(
    (safePage - 1) * DIARY_PAGE_SIZE,
    safePage * DIARY_PAGE_SIZE
  );

  const hasFilter =
    selectedYear !== "all" ||
    selectedMonth !== "all" ||
    searchQuery.trim() !== "" ||
    lastYearTodayOnly;

  const resetFilters = () => {
    setSelectedYear("all");
    setSelectedMonth("all");
    setSearchQuery("");
    setLastYearTodayOnly(false);
    setPage(1);
  };

  return (
    <div className="flex flex-col gap-4 w-full">
      {!isAuthenticated ? (
        <div className="p-12 text-center bg-surface-container-lowest rounded-lg border border-outline-variant flex flex-col items-center gap-3">
          <Lock className="w-8 h-8 text-on-surface-variant opacity-50" />
          <p className="ui-card-title text-on-surface">로그인이 필요합니다</p>
          <p className="ui-caption">하루 1회 일기를 작성하려면 로그인해 주세요.</p>
          <button
            type="button"
            onClick={() => signIn()}
            className="px-4 py-2 rounded-md bg-primary text-on-primary font-semibold text-xs cursor-pointer hover:opacity-90"
          >
            로그인
          </button>
        </div>
      ) : isLoading ? (
        <div className="p-12 text-center text-on-surface-variant flex items-center justify-center gap-2 text-xs">
          <Loader2 className="w-4 h-4 animate-spin text-primary" />
          <span>일기를 불러오는 중입니다.</span>
        </div>
      ) : diaries.length === 0 ? (
        <div className="p-12 text-center rounded-lg border border-dashed border-outline-variant flex flex-col items-center gap-2.5">
          <BookOpen className="w-7 h-7 text-on-surface-variant opacity-40" />
          <p className="text-sm font-medium text-on-surface">작성된 일기가 없습니다</p>
          <p className="text-xs text-on-surface-variant">
            오늘의 기록이나 사진을 첫 일기로 추가하세요.
          </p>
          <button
            type="button"
            onClick={onOpenWriteModal}
            className="mt-1 px-4 py-2 rounded-md bg-primary text-on-primary font-semibold text-xs cursor-pointer hover:opacity-90"
          >
            오늘 일기 작성
          </button>
        </div>
      ) : (
        <>
          {/* 연·월 점프 + 검색 + 작년 오늘 퀵 탐색 */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[160px]">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant/70"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setLastYearTodayOnly(false);
                  setPage(1);
                }}
                placeholder="일기 제목·내용 검색"
                className="w-full pl-8 pr-3 py-1.5 bg-surface-container-lowest border border-outline-variant rounded-md text-xs text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              />
            </div>

            <select
              value={selectedYear}
              aria-label="연도 선택"
              onChange={(e) => {
                setSelectedYear(e.target.value);
                setLastYearTodayOnly(false);
                setPage(1);
              }}
              className="px-2.5 py-1.5 bg-surface-container-lowest border border-outline-variant rounded-md text-xs text-on-surface tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 cursor-pointer"
            >
              <option value="all">전체 연도</option>
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {y}년
                </option>
              ))}
            </select>

            <select
              value={selectedMonth}
              aria-label="월 선택"
              onChange={(e) => {
                setSelectedMonth(e.target.value);
                setLastYearTodayOnly(false);
                setPage(1);
              }}
              className="px-2.5 py-1.5 bg-surface-container-lowest border border-outline-variant rounded-md text-xs text-on-surface tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 cursor-pointer"
            >
              <option value="all">전체 월</option>
              {Array.from({ length: 12 }, (_, i) => {
                const m = String(i + 1).padStart(2, "0");
                return (
                  <option key={m} value={m}>
                    {i + 1}월
                  </option>
                );
              })}
            </select>

            <button
              type="button"
              onClick={() => {
                setLastYearTodayOnly((prev) => !prev);
                setSelectedYear("all");
                setSelectedMonth("all");
                setPage(1);
              }}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                lastYearTodayOnly
                  ? "bg-primary text-on-primary border-primary"
                  : "bg-surface-container-lowest text-on-surface border-outline-variant hover:bg-surface-container-low"
              }`}
              title="예년 같은 날짜에 쓴 일기 보기"
            >
              <History size={12} />
              <span>과거 오늘</span>
            </button>

            {hasFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low cursor-pointer"
              >
                <X size={12} />
                <span>초기화</span>
              </button>
            )}
          </div>

          {filteredDiaries.length === 0 ? (
            <div className="p-10 text-center rounded-lg border border-dashed border-outline-variant space-y-2">
              <p className="text-sm font-medium text-on-surface">
                {lastYearTodayOnly ? "예년 오늘 작성한 일기가 없습니다" : "조건에 맞는 일기가 없습니다"}
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-semibold text-primary hover:underline cursor-pointer"
              >
                전체 일기 보기
              </button>
            </div>
          ) : (
            <>
              <div className="divide-y divide-outline-variant border-t border-b border-outline-variant">
                {pagedDiaries.map((diary) => (
                  <DiaryCard
                    key={diary._id}
                    diary={diary}
                    isExpanded={expandedDiaryIds.has(diary._id)}
                    onToggleExpand={onToggleExpand}
                    onExportToNote={onExportToNote}
                    onEdit={onEditDiary}
                    onViewImage={onViewImage}
                    onContextMenu={onContextMenu}
                  />
                ))}
              </div>

              <Pagination
                currentPage={safePage}
                totalItems={filteredDiaries.length}
                pageSize={DIARY_PAGE_SIZE}
                onPageChange={setPage}
              />
            </>
          )}
        </>
      )}
    </div>
  );
}
