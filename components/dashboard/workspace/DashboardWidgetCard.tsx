"use client";

import React from "react";
import Link from "next/link";
import { GripVertical, ChevronUp, ChevronDown, X } from "lucide-react";
import { WidgetIcon, getWidgetLink } from "./widgetMeta";
import type { WidgetItem } from "./types";

interface DashboardWidgetCardProps {
  widget: WidgetItem;
  widgetIdx: number;
  totalVisible: number;
  isDragging: boolean;
  isOver: boolean;
  draggedWidget: WidgetItem | null;
  onDragStart: (e: React.DragEvent, id: string) => void;
  onDragOver: (e: React.DragEvent, id: string) => void;
  onDragEnd: () => void;
  onDrop: (e: React.DragEvent, id: string) => void;
  onMove: (id: string, direction: "up" | "down") => void;
  onHide: (id: string) => void;
  onContextMenu: (e: React.MouseEvent) => void;
  children: React.ReactNode;
}

export function DashboardWidgetCard({
  widget,
  widgetIdx,
  totalVisible,
  isDragging,
  isOver,
  draggedWidget,
  onDragStart,
  onDragOver,
  onDragEnd,
  onDrop,
  onMove,
  onHide,
  onContextMenu,
  children,
}: DashboardWidgetCardProps) {
  return (
    <div
      onDragOver={(e) => onDragOver(e, widget.id)}
      onDrop={(e) => onDrop(e, widget.id)}
      onContextMenu={onContextMenu}
      className={`relative h-[340px] min-h-[340px] bg-surface-container-lowest border border-outline-variant rounded-2xl overflow-hidden flex flex-col justify-between shadow-xs transition-all duration-200 group ${
        isDragging
          ? "border border-dashed border-outline-variant bg-surface-container-low/60 scale-[0.99] opacity-80"
          : isOver
          ? "border border-on-surface-variant/45 ring-1 ring-on-surface-variant/20"
          : "hover:border-on-surface-variant/35"
      }`}
    >
      {/* 1. 드래그 오버 시 목표 위치 스켈레톤 와이어프레임 프리뷰 */}
      {isOver && draggedWidget && (
        <div className="absolute inset-0 z-30 rounded-2xl border border-dashed border-on-surface-variant/45 bg-surface-container-lowest/95 backdrop-blur-xs flex flex-col justify-between p-4 pointer-events-none text-on-surface">
          <div className="flex items-center justify-between pb-3 border-b border-outline-variant/60">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-surface-container border border-outline-variant/70 flex items-center justify-center text-on-surface-variant">
                <WidgetIcon id={draggedWidget.id} />
              </div>
              <span className="text-sm font-semibold text-on-surface">{draggedWidget.title}</span>
            </div>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant border border-outline-variant/70">
              여기로 이동
            </span>
          </div>

          <div className="space-y-2.5 py-2 flex-1 flex flex-col justify-center">
            <div className="h-3.5 w-4/5 rounded-full bg-surface-container-high/80" />
            <div className="h-3 w-3/5 rounded-full bg-surface-container/90" />
            <div className="grid grid-cols-2 gap-2 mt-2">
              <div className="h-16 rounded-lg bg-surface-container-low/80 border border-dashed border-outline-variant flex items-center justify-center text-xs font-medium text-on-surface-variant">
                위젯 배치 슬롯
              </div>
              <div className="h-16 rounded-lg bg-surface-container-low/80 border border-dashed border-outline-variant flex items-center justify-center text-xs font-medium text-on-surface-variant">
                새 순서로 정렬
              </div>
            </div>
            <div className="h-3 w-2/3 rounded-full bg-surface-container/80" />
          </div>

          <div className="pt-2 border-t border-outline-variant/50 flex items-center justify-center">
            <p className="text-xs font-medium text-on-surface-variant flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-on-surface-variant/60" />
              마우스를 놓으면 이 자리에 배치됩니다
            </p>
          </div>
        </div>
      )}

      {/* 2. 드래그 중인 원본 카드: 스켈레톤 고스트 와이어프레임 표시 */}
      {isDragging ? (
        <div className="h-full flex flex-col justify-between p-4 pointer-events-none bg-surface-container-low/50">
          <div className="flex items-center justify-between pb-3 border-b border-outline-variant/50">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-surface-container-high/80" />
              <div className="h-4 w-24 rounded-md bg-surface-container-high/80" />
            </div>
            <span className="text-[11px] font-medium text-on-surface-variant px-2 py-0.5 rounded-full bg-surface-container border border-outline-variant/70">
              이동 중...
            </span>
          </div>
          <div className="space-y-3 py-4 flex-1 flex flex-col justify-center">
            <div className="h-3 w-3/4 rounded-full bg-surface-container/90" />
            <div className="h-3 w-1/2 rounded-full bg-surface-container-high/70" />
            <div className="h-3 w-5/6 rounded-full bg-surface-container/90" />
            <div className="h-16 w-full rounded-xl bg-surface-container-low/80 border border-outline-variant/60 mt-2" />
          </div>
          <div className="h-2 w-1/3 rounded-full bg-surface-container/80" />
        </div>
      ) : (
        <>
          {/* 위젯 카드 상단 헤더: 상단 바만 드래그 가능 (본문 텍스트 복사 보호) */}
          <div
            draggable
            onDragStart={(e) => onDragStart(e, widget.id)}
            onDragEnd={onDragEnd}
            className="px-3.5 py-2.5 border-b border-outline-variant flex items-center justify-between text-sm cursor-grab active:cursor-grabbing bg-surface-container-low/40 select-none hover:bg-surface-container-low transition-colors group/header"
            title="상단 바를 잡고 드래그하여 순서를 변경하세요"
          >
            <div className="flex items-center gap-2 min-w-0">
              <GripVertical
                size={14}
                className="text-on-surface-variant/40 group-hover/header:text-primary transition-colors shrink-0"
              />
              <WidgetIcon id={widget.id} />
              <span className="ui-card-title truncate">{widget.title}</span>
            </div>

            <div
              className="flex items-center gap-1.5 shrink-0"
              draggable={false}
              onMouseDown={(e) => e.stopPropagation()}
            >
              {/* 모바일 친화적 위치 이동 버튼 */}
              <div className="flex items-center gap-0.5 mr-0.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onMove(widget.id, "up");
                  }}
                  disabled={widgetIdx === 0}
                  className="p-1 rounded text-on-surface-variant hover:text-primary hover:bg-surface-container disabled:opacity-20 disabled:hover:bg-transparent cursor-pointer disabled:cursor-not-allowed transition-colors"
                  title="이전 위치로 이동"
                >
                  <ChevronUp size={14} />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onMove(widget.id, "down");
                  }}
                  disabled={widgetIdx === totalVisible - 1}
                  className="p-1 rounded text-on-surface-variant hover:text-primary hover:bg-surface-container disabled:opacity-20 disabled:hover:bg-transparent cursor-pointer disabled:cursor-not-allowed transition-colors"
                  title="다음 위치로 이동"
                >
                  <ChevronDown size={14} />
                </button>
              </div>

              <Link
                href={getWidgetLink(widget.id)}
                className="text-xs text-primary hover:underline font-semibold flex items-center gap-0.5"
              >
                전체 →
              </Link>
              <button
                type="button"
                onClick={() => onHide(widget.id)}
                className="p-1 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
                title="위젯 닫기"
              >
                <X size={14} />
              </button>
            </div>
          </div>

          {/* 위젯 본문 영역: 자유로운 텍스트 선택, 복사, 붙여넣기 보장 */}
          <div className="p-3.5 sm:p-4 flex-1 min-h-0 flex flex-col text-sm text-on-surface select-text cursor-auto overflow-hidden">
            {children}
          </div>
        </>
      )}
    </div>
  );
}
