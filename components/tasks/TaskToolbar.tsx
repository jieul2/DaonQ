"use client";

import React from "react";
import { FolderPlus, LayoutGrid, List, Plus, Rows, Search, X } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { SaveStatusIndicator, type SaveStatus } from "@/components/common/SaveStatusIndicator";
import type { TaskViewMode } from "./types";

interface TaskToolbarProps {
  isLoggedIn: boolean;
  activeCount: number;
  saveStatus: SaveStatus;
  savedTimeStr: string;
  showDoneColumn: boolean;
  doneCount: number;
  viewMode: TaskViewMode;
  searchQuery: string;
  onToggleShowDone: () => void;
  onChangeViewMode: (mode: TaskViewMode) => void;
  onOpenCategoryModal: () => void;
  onOpenCreateTask: () => void;
  onSearchChange: (q: string) => void;
}

export function TaskToolbar({
  isLoggedIn,
  activeCount,
  saveStatus,
  savedTimeStr,
  showDoneColumn,
  doneCount,
  viewMode,
  searchQuery,
  onToggleShowDone,
  onChangeViewMode,
  onOpenCategoryModal,
  onOpenCreateTask,
  onSearchChange,
}: TaskToolbarProps) {
  return (
    <PageHeader
      title="할일"
      badge={`${activeCount}개`}
      actions={
        <>
          {isLoggedIn ? (
            <SaveStatusIndicator status={saveStatus} savedAt={savedTimeStr} />
          ) : (
            <span className="px-2 py-1 rounded bg-surface-container text-on-surface-variant text-xs shrink-0">
              게스트
            </span>
          )}

          <div className="relative w-36 sm:w-44 shrink-0">
            <Search
              size={13}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="검색"
              aria-label="할일 검색"
              className="w-full pl-8 pr-6 py-1.5 bg-surface-container-lowest border border-outline-variant rounded-md text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="검색어 지우기"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                <X size={12} />
              </button>
            )}
          </div>

          <div className="inline-flex items-center bg-surface-container-lowest p-0.5 rounded-md border border-outline-variant shrink-0">
            <button
              type="button"
              onClick={() => onChangeViewMode("list")}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === "list"
                  ? "bg-primary/10 text-primary"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <List size={13} />
              <span>리스트</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode("kanban")}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === "kanban"
                  ? "bg-primary/10 text-primary"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <LayoutGrid size={13} />
              <span>칸반</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode("swimlane")}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === "swimlane"
                  ? "bg-primary/10 text-primary"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <Rows size={13} />
              <span>스윔레인</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleShowDone}
            className={`ui-button inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
              showDoneColumn
                ? "bg-primary/10 text-primary border-primary/40"
                : "bg-surface-container-lowest text-on-surface border-outline-variant hover:bg-surface-container-low"
            }`}
          >
            <span>완료</span>
            <span className="text-[11px] tabular-nums opacity-80">{doneCount}</span>
          </button>

          <button
            type="button"
            onClick={onOpenCategoryModal}
            className="ui-button inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-surface-container-lowest hover:bg-surface-container-low border border-outline-variant text-on-surface cursor-pointer shrink-0 whitespace-nowrap"
            title="카테고리 관리"
          >
            <FolderPlus size={13} />
            <span>카테고리</span>
          </button>

          <button
            type="button"
            onClick={onOpenCreateTask}
            className="ui-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Plus size={14} />
            <span>새 할일</span>
          </button>
        </>
      }
    />
  );
}
