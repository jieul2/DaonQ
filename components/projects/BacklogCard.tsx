"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CheckCheck,
  Edit2,
  FileText,
  Share2,
  Trash2,
} from "lucide-react";
import type { BacklogItem } from "@/lib/roadmapTypes";

export function getPriorityBadge(p: BacklogItem["priority"]) {
  switch (p) {
    case "urgent":
      return { text: "긴급", className: "bg-red-500/12 text-red-600 dark:text-red-400 border-red-500/25" };
    case "high":
      return { text: "높음", className: "bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/25" };
    case "medium":
      return { text: "보통", className: "bg-primary/10 text-primary border-primary/20" };
    case "low":
    default:
      return {
        text: "낮음",
        className: "bg-surface-container text-on-surface-variant border-outline-variant",
      };
  }
}

export function GhostBacklogCard({ item }: { item: BacklogItem }) {
  return (
    <div className="border border-dashed border-primary/50 bg-primary/5 rounded-md px-3 py-2 pointer-events-none">
      <p className="text-sm font-medium text-primary/80 truncate">{item.title}</p>
    </div>
  );
}

interface BacklogCardProps {
  item: BacklogItem;
  colId: BacklogItem["status"];
  index: number;
  isDragging: boolean;
  onDragStart: (e: React.DragEvent, id: string) => void;
  onDragOver: (e: React.DragEvent, colId: BacklogItem["status"], idx: number) => void;
  onViewClick: (item: BacklogItem) => void;
  onShareClick: (id: string) => void;
  onEditClick: (item: BacklogItem) => void;
  onDeleteClick: (id: string) => void;
  onPromoteClick: (item: BacklogItem) => void;
  onCompleteClick: (item: BacklogItem) => void;
  onContextMenu: (e: React.MouseEvent, item: BacklogItem) => void;
}

export function BacklogCard({
  item,
  colId,
  index,
  isDragging,
  onDragStart,
  onDragOver,
  onViewClick,
  onShareClick,
  onEditClick,
  onDeleteClick,
  onPromoteClick,
  onCompleteClick,
  onContextMenu,
}: BacklogCardProps) {
  const badge = getPriorityBadge(item.priority);
  const hasDesc = Boolean(item.description && item.description.trim());

  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, item.id)}
      onDragOver={(e) => onDragOver(e, colId, index)}
      onClick={() => onViewClick(item)}
      onContextMenu={(e) => onContextMenu(e, item)}
      className={`group bg-surface-container-low/70 hover:bg-surface-container-low border border-outline-variant hover:border-primary/40 rounded-md px-3 py-2.5 space-y-2 transition-colors cursor-pointer ${
        isDragging ? "opacity-30 border-dashed" : ""
      }`}
    >
      {/* 상단: 우선순위 + 공유 배지 + 호버 액션 */}
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1 flex-wrap min-w-0">
          <span className={`px-1.5 py-0.5 rounded text-[11px] font-medium border leading-none ${badge.className}`}>
            {badge.text}
          </span>
          {item.isCardShared && (
            <span className="px-1.5 py-0.5 rounded text-[11px] bg-primary/10 text-primary leading-none">
              공유받음
            </span>
          )}
          {!item.isCardShared && (item.sharedWithEmails?.length || 0) > 0 && (
            <span className="px-1.5 py-0.5 rounded text-[11px] bg-surface-container text-on-surface-variant tabular-nums leading-none">
              공유 {item.sharedWithEmails?.length}
            </span>
          )}
        </div>

        <div
          className="flex items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          {!item.isCardShared && (
            <button
              type="button"
              onClick={() => onShareClick(item.id)}
              className="p-1 text-on-surface-variant hover:text-primary rounded cursor-pointer"
              title="이메일 공유"
              aria-label="이메일 공유"
            >
              <Share2 size={12} />
            </button>
          )}
          <button
            type="button"
            onClick={() => onEditClick(item)}
            className="p-1 text-on-surface-variant hover:text-on-surface rounded cursor-pointer"
            title="수정"
            aria-label="수정"
          >
            <Edit2 size={12} />
          </button>
          {!item.isCardShared && (
            <button
              type="button"
              onClick={() => onDeleteClick(item.id)}
              className="p-1 text-on-surface-variant hover:text-error rounded cursor-pointer"
              title="삭제"
              aria-label="삭제"
            >
              <Trash2 size={12} />
            </button>
          )}
        </div>
      </div>

      {/* 컴팩트 제목 (본문은 클릭 시 상세 모달에서 열람) */}
      <h4 className="text-sm font-medium text-on-surface leading-snug line-clamp-2 group-hover:text-primary transition-colors">
        {item.title}
      </h4>

      {/* 하단 한 줄 메타 + 전환/로드맵 링크 */}
      <div
        className="flex items-center justify-between gap-2 text-[11px] text-on-surface-variant pt-1"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="tabular-nums shrink-0">{item.createdAt.slice(5)}</span>
          {hasDesc && <FileText size={11} className="shrink-0 opacity-75" aria-label="상세 내용 있음" />}
          {item.tags.length > 0 && (
            <span className="truncate max-w-[84px]">
              #{item.tags[0]}
              {item.tags.length > 1 ? ` +${item.tags.length - 1}` : ""}
            </span>
          )}
        </div>

        {item.status !== "promoted" ? (
          <button
            type="button"
            onClick={() => onPromoteClick(item)}
            className="inline-flex items-center gap-0.5 text-[11px] font-medium text-primary hover:underline cursor-pointer shrink-0"
            title="프로젝트 로드맵으로 전환"
          >
            <Calendar size={11} />
            <span>전환</span>
          </button>
        ) : (
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onCompleteClick(item)}
              className="inline-flex items-center gap-0.5 text-[11px] text-on-surface-variant hover:text-primary cursor-pointer"
              title="완료 처리"
            >
              <CheckCheck size={11} />
            </button>
            <Link
              href={`/projects?id=${encodeURIComponent(item.id)}`}
              className="inline-flex items-center gap-0.5 text-[11px] font-medium text-primary hover:underline"
              title="로드맵 열기"
            >
              <span>로드맵</span>
              <ArrowRight size={10} />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
