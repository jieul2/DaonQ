"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, ChevronLeft, ChevronRight, Plus, RefreshCw, Filter, CalendarCheck2, Cloud } from "lucide-react";
import { SaveStatusIndicator, SaveStatus } from "@/components/common/SaveStatusIndicator";
import {
  CalendarCategory,
  CalendarViewMode,
  DEFAULT_CATEGORIES,
  GoogleCalendarStatus,
  ICloudCalendarStatus,
} from "./calendarTypes";

interface CalendarHeaderProps {
  year: number;
  month: number;
  viewMode: CalendarViewMode;
  setViewMode: (mode: CalendarViewMode) => void;
  saveStatus: SaveStatus;
  savedTimeStr: string;
  isLoading: boolean;
  onRefresh: () => void;
  onCreateEvent: () => void;
  googleStatus: GoogleCalendarStatus | null;
  isSyncingGoogle: boolean;
  onOpenGoogleModal: () => void;
  icloudStatus: ICloudCalendarStatus | null;
  isSyncingICloud: boolean;
  onOpenICloudModal: () => void;
  icloudCategories: CalendarCategory[];
  isCategoryFilterOpen: boolean;
  setIsCategoryFilterOpen: (open: boolean) => void;
  selectedCategoryFilter: string;
  setSelectedCategoryFilter: (cat: string) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onToday: () => void;
  onJumpToYearMonth: (year: number, monthIndex: number) => void;
}

const VIEW_TABS: ReadonlyArray<{ id: CalendarViewMode; label: string }> = [
  { id: "month", label: "월" },
  { id: "week", label: "주" },
  { id: "day", label: "일" },
  { id: "list", label: "목록" },
];

export function CalendarHeader({
  year,
  month,
  viewMode,
  setViewMode,
  saveStatus,
  savedTimeStr,
  isLoading,
  onRefresh,
  onCreateEvent,
  googleStatus,
  isSyncingGoogle,
  onOpenGoogleModal,
  icloudStatus,
  isSyncingICloud,
  onOpenICloudModal,
  icloudCategories,
  isCategoryFilterOpen,
  setIsCategoryFilterOpen,
  selectedCategoryFilter,
  setSelectedCategoryFilter,
  onPrevMonth,
  onNextMonth,
  onToday,
  onJumpToYearMonth,
}: CalendarHeaderProps) {
  const filterBtnRef = useRef<HTMLButtonElement>(null);
  const filterMenuRef = useRef<HTMLDivElement>(null);
  const [filterPos, setFilterPos] = useState<{ top: number; left: number } | null>(null);
  const pickerRef = useRef<HTMLDivElement>(null);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(year);

  useEffect(() => {
    if (!isPickerOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setIsPickerOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsPickerOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [isPickerOpen]);

  useEffect(() => {
    if (!isCategoryFilterOpen) return;
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (filterBtnRef.current?.contains(target) || filterMenuRef.current?.contains(target)) {
        return;
      }
      setIsCategoryFilterOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsCategoryFilterOpen(false);
    };
    const onReposition = () => {
      setIsCategoryFilterOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onReposition, true);
    window.addEventListener("resize", onReposition);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onReposition, true);
      window.removeEventListener("resize", onReposition);
    };
  }, [isCategoryFilterOpen, setIsCategoryFilterOpen]);

  const handleToggleFilter = () => {
    if (isCategoryFilterOpen) {
      setIsCategoryFilterOpen(false);
      return;
    }
    const rect = filterBtnRef.current?.getBoundingClientRect();
    if (rect) {
      const menuW = 192;
      const left = Math.max(8, Math.min(window.innerWidth - menuW - 8, rect.right - menuW));
      setFilterPos({ top: rect.bottom + 6, left });
    }
    setIsCategoryFilterOpen(true);
  };

  const handleTogglePicker = () => {
    if (!isPickerOpen) setPickerYear(year);
    setIsPickerOpen((v) => !v);
  };

  const handleSelectMonth = (monthIdx: number) => {
    const safeYear = Number.isFinite(pickerYear) ? Math.min(2100, Math.max(1970, pickerYear)) : year;
    onJumpToYearMonth(safeYear, monthIdx);
    setIsPickerOpen(false);
  };

  const activeCategoryLabel =
    selectedCategoryFilter === "all"
      ? "분류"
      : DEFAULT_CATEGORIES.find((c) => c.id === selectedCategoryFilter)?.label ||
        icloudCategories.find((c) => c.id === selectedCategoryFilter)?.label ||
        "분류";

  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-outline-variant">
      {/* 좌측: 연월 빠른 이동 + 네비게이션 */}
      <div className="flex items-center gap-2.5 min-w-0 flex-wrap">
        <div className="relative" ref={pickerRef}>
          <button
            type="button"
            onClick={handleTogglePicker}
            aria-expanded={isPickerOpen}
            aria-label="연도 및 월 선택"
            className="inline-flex items-center gap-1 px-1.5 py-1 -mx-1.5 rounded-md hover:bg-surface-container-low text-xl sm:text-[22px] font-semibold text-on-surface tabular-nums tracking-tight whitespace-nowrap cursor-pointer transition-colors"
          >
            <span>
              {year}년 {month + 1}월
            </span>
            <ChevronDown
              size={16}
              className={`text-on-surface-variant transition-transform ${
                isPickerOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {isPickerOpen && (
            <div className="absolute left-0 top-full mt-1.5 w-60 rounded-lg border border-outline-variant bg-surface-container-lowest shadow-md p-3 z-40 space-y-3">
              {/* 연도 직접 입력 + 증감 */}
              <div className="flex items-center justify-between gap-1.5">
                <button
                  type="button"
                  onClick={() => setPickerYear((y) => Math.max(1970, y - 1))}
                  aria-label="이전 연도"
                  className="p-1.5 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low cursor-pointer"
                >
                  <ChevronLeft size={15} />
                </button>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={1970}
                    max={2100}
                    value={pickerYear}
                    onChange={(e) => setPickerYear(Number(e.target.value))}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleSelectMonth(month);
                      }
                    }}
                    aria-label="연도 입력"
                    className="w-20 text-center py-1 rounded-md border border-outline-variant bg-surface-container-low text-sm font-semibold text-on-surface tabular-nums focus:outline-none focus:border-primary"
                  />
                  <span className="text-xs text-on-surface-variant">년</span>
                </div>
                <button
                  type="button"
                  onClick={() => setPickerYear((y) => Math.min(2100, y + 1))}
                  aria-label="다음 연도"
                  className="p-1.5 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low cursor-pointer"
                >
                  <ChevronRight size={15} />
                </button>
              </div>

              {/* 1월 ~ 12월 선택 그리드 */}
              <div className="grid grid-cols-4 gap-1">
                {Array.from({ length: 12 }, (_, idx) => {
                  const isCurrent = pickerYear === year && idx === month;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectMonth(idx)}
                      className={`py-1.5 rounded-md text-xs tabular-nums transition-colors cursor-pointer ${
                        isCurrent
                          ? "bg-primary text-on-primary font-semibold"
                          : "text-on-surface hover:bg-surface-container-low"
                      }`}
                    >
                      {idx + 1}월
                    </button>
                  );
                })}
              </div>

              {/* 빠른 이동 */}
              <div className="pt-2 border-t border-outline-variant/70 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1">
                  {[1, 4].map((offset) => (
                    <button
                      key={offset}
                      type="button"
                      onClick={() => setPickerYear((y) => Math.max(1970, y - offset))}
                      className="px-2 py-1 rounded border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low tabular-nums cursor-pointer"
                    >
                      -{offset}년
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onToday();
                    setIsPickerOpen(false);
                  }}
                  className="px-2 py-1 rounded text-primary hover:bg-primary/10 font-medium cursor-pointer"
                >
                  이번 달
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="inline-flex items-center gap-0.5 ml-1">
          <button
            type="button"
            onClick={onPrevMonth}
            aria-label="이전"
            className="p-1.5 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={onToday}
            className="px-2.5 py-1 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-xs font-medium text-on-surface transition-colors cursor-pointer whitespace-nowrap"
          >
            오늘
          </button>
          <button
            type="button"
            onClick={onNextMonth}
            aria-label="다음"
            className="p-1.5 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        <SaveStatusIndicator status={saveStatus} savedAt={savedTimeStr} />
      </div>

      {/* 우측: 보기 전환 + 분류 필터 + Google + 추가 */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar scrollbar-none flex-nowrap">
        <div className="inline-flex items-center bg-surface-container-lowest p-0.5 rounded-md border border-outline-variant shrink-0">
          {VIEW_TABS.map((tab) => {
            const active = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id)}
                className={`px-2.5 py-1 rounded text-xs transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? "bg-primary/10 text-primary font-semibold"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="shrink-0">
          <button
            ref={filterBtnRef}
            type="button"
            onClick={handleToggleFilter}
            aria-expanded={isCategoryFilterOpen}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              selectedCategoryFilter !== "all"
                ? "border-primary/40 bg-primary/10 text-primary"
                : "border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface"
            }`}
          >
            <Filter size={12} />
            <span>{activeCategoryLabel}</span>
          </button>

          {isCategoryFilterOpen &&
            filterPos &&
            typeof document !== "undefined" &&
            createPortal(
              <div
                ref={filterMenuRef}
                style={{ top: `${filterPos.top}px`, left: `${filterPos.left}px` }}
                className="fixed w-48 max-h-80 overflow-y-auto bg-surface-container-lowest border border-outline-variant rounded-lg shadow-md p-1 z-[9999] space-y-0.5"
              >
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategoryFilter("all");
                    setIsCategoryFilterOpen(false);
                  }}
                  className={`w-full text-left px-2.5 py-1.5 rounded text-xs cursor-pointer transition-colors ${
                    selectedCategoryFilter === "all"
                      ? "bg-primary/10 text-primary font-medium"
                      : "text-on-surface hover:bg-surface-container-low"
                  }`}
                >
                  전체 일정
                </button>
                {icloudCategories.length > 0 && (
                  <>
                    <div className="my-1 border-t border-outline-variant/60" />
                    <p className="px-2.5 pt-1 pb-0.5 text-[11px] font-medium text-on-surface-variant">
                      iCloud 캘린더
                    </p>
                    {icloudCategories.map((c) => (
                      <button
                        type="button"
                        key={c.id}
                        onClick={() => {
                          setSelectedCategoryFilter(c.id);
                          setIsCategoryFilterOpen(false);
                        }}
                        className={`w-full text-left px-2.5 py-1.5 rounded text-xs flex items-center gap-2 cursor-pointer transition-colors ${
                          selectedCategoryFilter === c.id
                            ? "bg-primary/10 text-primary font-medium"
                            : "text-on-surface hover:bg-surface-container-low"
                        }`}
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: c.color }}
                        />
                        <span className="truncate">{c.label}</span>
                      </button>
                    ))}
                  </>
                )}
                <div className="my-1 border-t border-outline-variant/60" />
                {icloudCategories.length > 0 && (
                  <p className="px-2.5 pt-1 pb-0.5 text-[11px] font-medium text-on-surface-variant">
                    다온큐 기본 분류
                  </p>
                )}
                {DEFAULT_CATEGORIES.map((c) => (
                  <button
                    type="button"
                    key={c.id}
                    onClick={() => {
                      setSelectedCategoryFilter(c.id);
                      setIsCategoryFilterOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded text-xs flex items-center gap-2 cursor-pointer transition-colors ${
                      selectedCategoryFilter === c.id
                        ? "bg-primary/10 text-primary font-medium"
                        : "text-on-surface hover:bg-surface-container-low"
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: c.color }}
                    />
                    <span className="truncate">{c.label}</span>
                  </button>
                ))}
              </div>,
              document.body
            )}
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={isLoading}
          aria-label="새로고침"
          title="새로고침"
          className="p-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface-variant hover:text-on-surface cursor-pointer shrink-0 transition-colors"
        >
          <RefreshCw size={14} className={isLoading ? "animate-spin text-primary" : ""} />
        </button>

        <button
          type="button"
          onClick={onOpenGoogleModal}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-xs font-medium text-on-surface cursor-pointer shrink-0 whitespace-nowrap transition-colors"
          title={
            googleStatus?.connected
              ? `Google 캘린더 연결됨 (${googleStatus.googleEmail || ""})`
              : "Google 캘린더 연동"
          }
        >
          {isSyncingGoogle ? (
            <RefreshCw size={12} className="animate-spin text-primary" />
          ) : (
            <CalendarCheck2
              size={13}
              className={googleStatus?.connected ? "text-emerald-600 dark:text-emerald-400" : "text-on-surface-variant"}
            />
          )}
          <span className="hidden sm:inline">Google</span>
        </button>

        <button
          type="button"
          onClick={onOpenICloudModal}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-xs font-medium text-on-surface cursor-pointer shrink-0 whitespace-nowrap transition-colors"
          title={
            icloudStatus?.connected
              ? `iCloud 캘린더 연결됨 (${icloudStatus.appleId || ""})`
              : "iCloud 캘린더 연동"
          }
        >
          {isSyncingICloud ? (
            <RefreshCw size={12} className="animate-spin text-primary" />
          ) : (
            <Cloud
              size={13}
              className={
                icloudStatus?.connected
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-on-surface-variant"
              }
            />
          )}
          <span className="hidden sm:inline">iCloud</span>
        </button>

        <button
          type="button"
          onClick={onCreateEvent}
          className="ui-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary hover:opacity-90 text-on-primary cursor-pointer shrink-0 whitespace-nowrap transition-opacity"
        >
          <Plus size={14} />
          <span>일정</span>
        </button>
      </div>
    </div>
  );
}
