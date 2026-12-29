"use client";

import React from "react";
import { ChevronsUpDown, PenSquare, Plus, Search } from "lucide-react";
import { SaveStatusIndicator, type SaveStatus } from "@/components/common/SaveStatusIndicator";
import type { DiaryTab } from "./types";

interface DiaryHeaderProps {
  activeTab: DiaryTab;
  onTabChange: (tab: DiaryTab) => void;
  saveStatus: SaveStatus;
  savedTimeStr: string;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  diaryCount: number;
  allDiariesExpanded: boolean;
  onToggleExpandAll: () => void;
  onOpenWriteDiary: () => void;
  onOpenCreateNote: () => void;
}

export function DiaryHeader({
  activeTab,
  onTabChange,
  saveStatus,
  savedTimeStr,
  searchQuery,
  onSearchChange,
  diaryCount,
  allDiariesExpanded,
  onToggleExpandAll,
  onOpenWriteDiary,
  onOpenCreateNote,
}: DiaryHeaderProps) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 pb-2 border-b border-outline-variant">
      <div className="flex items-center gap-2 flex-wrap min-w-0 flex-1 w-full">
        <h1 className="ui-page-title break-keep">일기</h1>
        <div className="flex items-center bg-surface-container-low p-0.5 rounded-md border border-outline-variant">
          <button
            type="button"
            onClick={() => onTabChange("diary")}
            className={`px-3 py-1.5 rounded text-sm font-semibold transition-[color,background-color,border-color,opacity,transform] cursor-pointer ${
              activeTab === "diary"
                ? "bg-surface-container text-on-surface font-bold"
                : "text-on-surface-variant hover:text-on-surface font-light"
            }`}
          >
            오늘의 일기
          </button>
          <button
            type="button"
            onClick={() => onTabChange("notes")}
            className={`px-3 py-1.5 rounded text-sm font-semibold transition-[color,background-color,border-color,opacity,transform] cursor-pointer ${
              activeTab === "notes"
                ? "bg-surface-container text-on-surface font-bold"
                : "text-on-surface-variant hover:text-on-surface font-light"
            }`}
          >
            지식 노트
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar scrollbar-none flex-nowrap py-1 max-w-full w-full lg:w-auto lg:shrink-0 text-sm">
        <SaveStatusIndicator status={saveStatus} savedAt={savedTimeStr} />

        <div className="relative flex items-center shrink-0">
          <Search className="w-4 h-4 absolute left-2.5 text-on-surface-variant pointer-events-none" />
          <input
            type="text"
            placeholder={activeTab === "diary" ? "일기 검색..." : "지식노트 검색..."}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="bg-surface-container-low pl-8 pr-3 py-2 rounded-md border border-outline-variant text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus:border-primary w-36 sm:w-48 font-medium shrink-0"
          />
        </div>

        {activeTab === "diary" ? (
          <>
            {diaryCount > 0 && (
              <button
                type="button"
                onClick={onToggleExpandAll}
                className="flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-container-low hover:bg-surface-container text-on-surface-variant hover:text-on-surface text-sm font-medium border border-outline-variant transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                title={allDiariesExpanded ? "모든 일기 접기" : "모든 일기 펼치기"}
              >
                <ChevronsUpDown className="w-4 h-4 text-primary shrink-0" />
                <span>{allDiariesExpanded ? "모두 접기" : "모두 펼치기"}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenWriteDiary}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-primary text-on-primary text-sm font-bold hover:opacity-90 transition-opacity shadow-xs cursor-pointer shrink-0 whitespace-nowrap"
            >
              <PenSquare className="w-4 h-4 shrink-0" />
              <span>오늘의 일기 쓰기</span>
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={onOpenCreateNote}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-primary text-on-primary text-sm font-bold hover:opacity-90 transition-opacity shadow-xs cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>새 지식노트 작성</span>
          </button>
        )}
      </div>
    </div>
  );
}
