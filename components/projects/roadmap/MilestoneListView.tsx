"use client";

import React, { useMemo } from "react";
import { MessageSquare, Pencil, Plus, Trash2, User } from "lucide-react";
import { RoadmapItem } from "@/lib/roadmapTypes";
import { DEFAULT_BAR_COLOR, RoadmapContextTarget } from "./types";
import { formatShortDate, getDurationDays } from "./timelineUtils";

interface MilestoneListViewProps {
  items: RoadmapItem[];
  totalCount: number;
  searchQuery: string;
  readOnly?: boolean;
  onResetSearch: () => void;
  onOpenComments: (itemId: string) => void;
  onOpenEditItem: (item: RoadmapItem) => void;
  onDeleteItem: (itemId: string) => void;
  onOpenCreateItem: () => void;
  onOpenContextMenu: (e: React.MouseEvent, target: RoadmapContextTarget) => void;
}

export function MilestoneListView({
  items,
  totalCount,
  searchQuery,
  readOnly = false,
  onResetSearch,
  onOpenComments,
  onOpenEditItem,
  onDeleteItem,
  onOpenCreateItem,
  onOpenContextMenu,
}: MilestoneListViewProps) {
  const sortedItems = useMemo(() => {
    return [...items].sort((a, b) => {
      if (a.startDate !== b.startDate) return a.startDate.localeCompare(b.startDate);
      return a.endDate.localeCompare(b.endDate);
    });
  }, [items]);

  if (totalCount === 0) {
    return (
      <div className="rounded-lg border border-dashed border-outline-variant bg-surface-container-lowest px-6 py-16 text-center space-y-3">
        <p className="text-sm font-medium text-on-surface">
          등록된 세부 일정이 없습니다.
        </p>
        <p className="text-xs text-on-surface-variant">
          이 프로젝트에서 언제 무엇을 진행할지 항목을 추가해 보세요.
        </p>
        {!readOnly && (
          <button
            type="button"
            onClick={onOpenCreateItem}
            className="ui-button inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer"
          >
            <Plus size={14} />
            <span>첫 일정 추가</span>
          </button>
        )}
      </div>
    );
  }

  if (sortedItems.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-outline-variant bg-surface-container-lowest px-6 py-14 text-center space-y-2">
        <p className="text-sm font-medium text-on-surface">
          &apos;{searchQuery}&apos; 검색 결과가 없습니다.
        </p>
        <button
          type="button"
          onClick={onResetSearch}
          className="ui-button px-3 py-1.5 rounded-md border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low cursor-pointer"
        >
          검색 초기화
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-outline-variant bg-surface-container-lowest overflow-hidden">
      <div className="hidden sm:grid grid-cols-12 gap-3 px-4 py-2.5 bg-surface-container-low border-b border-outline-variant text-xs font-medium text-on-surface-variant">
        <div className="col-span-5">일정 항목</div>
        <div className="col-span-3">기간</div>
        <div className="col-span-2">담당</div>
        <div className="col-span-2 text-right">관리</div>
      </div>

      <div className="divide-y divide-outline-variant">
        {sortedItems.map((item) => {
          const color = item.color || DEFAULT_BAR_COLOR;
          const days = getDurationDays(item.startDate, item.endDate);
          return (
            <div
              key={item.id}
              onClick={() => onOpenComments(item.id)}
              onContextMenu={(e) => onOpenContextMenu(e, { kind: "item", item })}
              className="group grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-3 px-4 py-3 items-center hover:bg-surface-container-low transition-colors cursor-pointer"
            >
              <div className="sm:col-span-5 flex items-center gap-2.5 min-w-0">
                <span
                  aria-hidden="true"
                  className="w-1 h-6 rounded-full shrink-0"
                  style={{ backgroundColor: color }}
                />
                <span className="text-sm font-medium text-on-surface group-hover:text-primary truncate transition-colors">
                  {item.title}
                </span>
              </div>

              <div className="sm:col-span-3 flex items-center gap-2 text-xs text-on-surface-variant tabular-nums pl-3.5 sm:pl-0">
                <span>
                  {formatShortDate(item.startDate)} – {formatShortDate(item.endDate)}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-surface-container text-[11px] shrink-0">
                  {days}일
                </span>
              </div>

              <div className="sm:col-span-2 flex items-center gap-1.5 text-xs text-on-surface-variant pl-3.5 sm:pl-0 min-w-0">
                {item.assignee ? (
                  <>
                    <User size={12} className="shrink-0" />
                    <span className="truncate">{item.assignee}</span>
                  </>
                ) : (
                  <span className="text-on-surface-variant/60">-</span>
                )}
              </div>

              <div
                className="sm:col-span-2 flex items-center sm:justify-end gap-1 pl-3.5 sm:pl-0"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => onOpenComments(item.id)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs text-on-surface-variant hover:text-primary hover:bg-surface-container transition-colors cursor-pointer tabular-nums"
                  title="댓글 보기"
                >
                  <MessageSquare size={13} />
                  <span>{item.comments?.length || 0}</span>
                </button>
                {!readOnly && (
                  <>
                    <button
                      type="button"
                      onClick={() => onOpenEditItem(item)}
                      className="p-1.5 rounded-md text-on-surface-variant hover:text-primary hover:bg-surface-container transition-colors cursor-pointer"
                      title="수정"
                      aria-label="일정 수정"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteItem(item.id)}
                      className="p-1.5 rounded-md text-on-surface-variant hover:text-error hover:bg-error/10 transition-colors cursor-pointer"
                      title="삭제"
                      aria-label="일정 삭제"
                    >
                      <Trash2 size={13} />
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
