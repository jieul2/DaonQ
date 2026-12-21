"use client";

import React from "react";
import { FolderPlus, LayoutGrid, Rows, Search } from "lucide-react";
import { SaveStatusIndicator, type SaveStatus } from "@/components/common/SaveStatusIndicator";

interface TaskToolbarProps {
  isLoggedIn: boolean;
  saveStatus: SaveStatus;
  savedTimeStr: string;
  showDoneColumn: boolean;
  doneCount: number;
  viewMode: "kanban" | "swimlane";
  searchQuery: string;
  onToggleShowDone: () => void;
  onChangeViewMode: (mode: "kanban" | "swimlane") => void;
  onOpenCategoryModal: () => void;
  onSearchChange: (q: string) => void;
}

export function TaskToolbar({
  isLoggedIn,
  saveStatus,
  savedTimeStr,
  showDoneColumn,
  doneCount,
  viewMode,
  searchQuery,
  onToggleShowDone,
  onChangeViewMode,
  onOpenCategoryModal,
  onSearchChange,
}: TaskToolbarProps) {
  return (
    <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 border-b border-outline-variant pb-3">
      <div className="flex items-center gap-2 min-w-0 flex-1 w-full">
        <h1 className="ui-page-title break-keep">할일</h1>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar scrollbar-none flex-nowrap py-1 max-w-full w-full xl:w-auto xl:shrink-0 text-sm">
        {isLoggedIn ? (
          <SaveStatusIndicator status={saveStatus} savedAt={savedTimeStr} />
        ) : (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-container-low text-on-surface-variant text-xs font-mono border border-outline-variant shrink-0 whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            <span>게스트 모드</span>
          </div>
        )}

        <button
          type="button"
          onClick={onToggleShowDone}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer border shrink-0 whitespace-nowrap ${
            showDoneColumn
              ? "bg-primary text-on-primary border-primary font-semibold"
              : "bg-surface-container-low text-on-surface border-outline-variant font-light hover:bg-surface-container"
          }`}
          title={showDoneColumn ? "완료 보드 숨기기" : "완료 보드 표시하기"}
        >
          <span>완료</span>
          <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-black/10 tabular-nums">
            {doneCount}
          </span>
        </button>

        <div className="flex items-center bg-surface-container-low p-0.5 rounded-md border border-outline-variant shrink-0 whitespace-nowrap">
          <button
            type="button"
            onClick={() => onChangeViewMode("kanban")}
            className={`flex items-center gap-1 px-3 py-1.5 rounded text-sm transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
              viewMode === "kanban"
                ? "bg-surface-container text-on-surface font-semibold"
                : "text-on-surface-variant font-light hover:text-on-surface"
            }`}
          >
            <LayoutGrid size={15} />
            <span>칸반 보드</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeViewMode("swimlane")}
            className={`flex items-center gap-1 px-3 py-1.5 rounded text-sm transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
              viewMode === "swimlane"
                ? "bg-surface-container text-on-surface font-semibold"
                : "text-on-surface-variant font-light hover:text-on-surface"
            }`}
          >
            <Rows size={15} />
            <span>스윔레인</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenCategoryModal}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-container-low hover:bg-surface-container border border-outline-variant font-medium text-on-surface transition-colors cursor-pointer text-sm shrink-0 whitespace-nowrap"
        >
          <FolderPlus size={15} className="text-primary" />
          <span>카테고리 관리</span>
        </button>

        <div className="relative w-40 sm:w-48 shrink-0">
          <Search
            size={15}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="할일·메모 검색"
            className="w-full pl-8 pr-2.5 py-1.5 bg-surface-container-low border border-outline-variant rounded-md text-sm text-on-surface focus:outline-none focus:border-primary font-light"
          />
        </div>
      </div>
    </div>
  );
}
