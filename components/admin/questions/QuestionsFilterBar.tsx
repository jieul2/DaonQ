"use client";

import { ArrowUpDown, LayoutGrid, List, Search, X } from "lucide-react";
import type { ViewMode } from "./types";

interface QuestionsFilterBarProps {
  totalCount: number;
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  sortBy: string;
  onSortChange: (value: string) => void;
  filterSubject: string;
  onSubjectChange: (value: string) => void;
  filterExamType: string;
  onExamTypeChange: (value: string) => void;
  subjects: string[];
  examTypes: string[];
}

export function QuestionsFilterBar({
  totalCount,
  viewMode,
  onChangeViewMode,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  filterSubject,
  onSubjectChange,
  filterExamType,
  onExamTypeChange,
  subjects,
  examTypes,
}: QuestionsFilterBarProps) {
  return (
    <>
      <div className="flex justify-between items-center border-b border-outline-variant pb-2.5 gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-semibold text-on-surface">등록된 문제 목록</h3>
          <span className="ui-badge bg-primary/10 text-primary px-2 py-0.5 rounded-md border border-primary/20">
            {totalCount.toLocaleString()}개 문항
          </span>
        </div>

        <div className="flex items-center bg-surface-container-low p-0.5 rounded-md border border-outline-variant">
          <button
            type="button"
            onClick={() => onChangeViewMode("card")}
            className={`px-2 py-1 rounded text-xs transition-colors flex items-center gap-1 cursor-pointer ${
              viewMode === "card"
                ? "bg-surface-container text-on-surface font-semibold"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
            title="카드 뷰로 보기"
          >
            <LayoutGrid size={13} />
            <span className="hidden sm:inline">카드</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeViewMode("list")}
            className={`px-2 py-1 rounded text-xs transition-colors flex items-center gap-1 cursor-pointer ${
              viewMode === "list"
                ? "bg-surface-container text-on-surface font-semibold"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
            title="리스트 뷰로 보기"
          >
            <List size={13} />
            <span className="hidden sm:inline">리스트</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
        <div className="relative sm:col-span-2 lg:col-span-1 flex items-center">
          <Search
            size={14}
            className="absolute left-2.5 text-on-surface-variant pointer-events-none"
          />
          <input
            type="text"
            placeholder="문제 내용 또는 ID 검색..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-8 pr-8 py-1.5 bg-surface-container-low border border-outline-variant rounded-md text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus:border-primary text-on-surface placeholder:text-on-surface-variant/60"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="absolute right-2 h-full flex items-center justify-center text-on-surface-variant hover:text-on-surface cursor-pointer"
              title="검색어 초기화"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="relative flex items-center">
          <ArrowUpDown
            size={14}
            className="absolute left-2.5 text-on-surface-variant pointer-events-none"
          />
          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 bg-surface-container-low border border-outline-variant rounded-md text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus:border-primary cursor-pointer text-on-surface font-medium"
          >
            <option value="default">기본 정렬</option>
            <option value="attempts-desc">풀이 많은 순</option>
            <option value="attempts-asc">풀이 적은 순</option>
          </select>
        </div>

        <select
          value={filterSubject}
          onChange={(e) => onSubjectChange(e.target.value)}
          className="w-full bg-surface-container-low border border-outline-variant rounded-md px-3 py-1.5 text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus:border-primary cursor-pointer text-on-surface font-medium"
        >
          {subjects.map((subject) => (
            <option key={subject} value={subject}>
              {subject === "All" ? "전체 과목 필터" : subject}
            </option>
          ))}
        </select>

        <select
          value={filterExamType}
          onChange={(e) => onExamTypeChange(e.target.value)}
          className="w-full bg-surface-container-low border border-outline-variant rounded-md px-3 py-1.5 text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus:border-primary cursor-pointer text-on-surface font-medium"
        >
          {examTypes.map((examType) => (
            <option key={examType} value={examType}>
              {examType === "All" ? "전체 회차 필터" : examType}
            </option>
          ))}
        </select>
      </div>
    </>
  );
}
