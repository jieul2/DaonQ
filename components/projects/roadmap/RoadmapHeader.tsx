"use client";

import React from "react";
import {
  ArrowLeft,
  Calendar as CalendarIcon,
  CheckCheck,
  FileText,
  Plus,
  RotateCcw,
  Share2,
} from "lucide-react";
import { BacklogItem, ProjectRoadmap } from "@/lib/roadmapTypes";
import { SaveStatusIndicator, SaveStatus } from "@/components/common/SaveStatusIndicator";
import { formatShortDate } from "./timelineUtils";

interface RoadmapHeaderProps {
  roadmap: ProjectRoadmap;
  activeProject: BacklogItem;
  readOnly: boolean;
  isShared: boolean;
  saveStatus: SaveStatus;
  savedTimeStr: string;
  showMemo: boolean;
  onToggleMemo: () => void;
  onBackToList: () => void;
  onRestoreProject: (proj: BacklogItem) => void;
  onCompleteProject: (proj: BacklogItem) => void;
  onOpenDateModal: () => void;
  onOpenInviteModal: () => void;
  onOpenCreateItem: () => void;
}

export function RoadmapHeader({
  roadmap,
  activeProject,
  readOnly,
  isShared,
  saveStatus,
  savedTimeStr,
  showMemo,
  onToggleMemo,
  onBackToList,
  onRestoreProject,
  onCompleteProject,
  onOpenDateModal,
  onOpenInviteModal,
  onOpenCreateItem,
}: RoadmapHeaderProps) {
  const isCompleted = activeProject.status === "completed";

  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-outline-variant">
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <button
          type="button"
          onClick={onBackToList}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-xs font-medium text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer shrink-0"
        >
          <ArrowLeft size={13} />
          <span>목록으로</span>
        </button>

        <div className="flex items-center gap-2 min-w-0 flex-wrap">
          <h1 className="ui-page-title truncate max-w-lg break-keep">{activeProject.title}</h1>
          <span
            className={`px-2 py-0.5 rounded-sm text-[11px] font-medium shrink-0 ${
              isCompleted
                ? "bg-surface-container text-on-surface-variant"
                : "bg-primary/10 text-primary"
            }`}
          >
            {isCompleted ? "완료됨" : "진행 중"}
          </span>
          {isShared && (
            <span className="px-2 py-0.5 rounded-sm bg-surface-container text-on-surface-variant text-[11px] shrink-0">
              {readOnly ? "읽기 전용" : "공유받음"}
            </span>
          )}
          <button
            type="button"
            onClick={onOpenDateModal}
            disabled={readOnly}
            className="hidden sm:inline-flex items-center gap-1 text-xs text-on-surface-variant hover:text-primary tabular-nums disabled:pointer-events-none cursor-pointer"
            title="기간 수정"
          >
            <CalendarIcon size={12} />
            <span>
              {formatShortDate(roadmap.startDate)} – {formatShortDate(roadmap.endDate)}
            </span>
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar scrollbar-none flex-nowrap py-0.5 max-w-full lg:shrink-0">
        <SaveStatusIndicator status={saveStatus} savedAt={savedTimeStr} />

        {activeProject.description && (
          <button
            type="button"
            onClick={onToggleMemo}
            className={`ui-button inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
              showMemo
                ? "border-primary bg-primary/10 text-primary"
                : "border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface"
            }`}
          >
            <FileText size={13} />
            <span>메모</span>
          </button>
        )}

        {!readOnly &&
          (isCompleted ? (
            <button
              type="button"
              onClick={() => onRestoreProject(activeProject)}
              className="ui-button inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface cursor-pointer shrink-0 whitespace-nowrap"
            >
              <RotateCcw size={13} />
              <span>복원</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onCompleteProject(activeProject)}
              className="ui-button inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface cursor-pointer shrink-0 whitespace-nowrap"
            >
              <CheckCheck size={13} />
              <span>완료</span>
            </button>
          ))}

        {!readOnly && (
          <button
            type="button"
            onClick={onOpenDateModal}
            className="ui-button inline-flex sm:hidden items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface cursor-pointer shrink-0 whitespace-nowrap"
          >
            <CalendarIcon size={13} />
            <span>기간</span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenInviteModal}
          className="ui-button inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Share2 size={13} />
          <span>공유</span>
        </button>

        {!readOnly && (
          <button
            type="button"
            onClick={onOpenCreateItem}
            className="ui-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Plus size={14} />
            <span>일정 추가</span>
          </button>
        )}
      </div>
    </div>
  );
}
