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
    <section
      onDragOver={(e) => onDragOver(e, widget.id)}
      onDrop={(e) => onDrop(e, widget.id)}
      onDragEnd={onDragEnd}
      onContextMenu={onContextMenu}
      className={`relative h-[300px] min-h-[300px] bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden flex flex-col transition-[border-color,opacity,transform] duration-150 group ${
        isDragging
          ? "border-dashed bg-surface-container-low/60 scale-[0.99] opacity-60"
          : isOver
          ? "border-primary/60 ring-1 ring-primary/25"
          : "hover:border-outline"
      }`}
    >
      {isOver && draggedWidget && (
        <div className="absolute inset-0 z-30 rounded-lg border border-dashed border-primary/50 bg-surface-container-lowest/95 flex flex-col items-center justify-center gap-2 p-4 pointer-events-none text-on-surface">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <WidgetIcon id={draggedWidget.id} />
            <span>{draggedWidget.title}</span>
          </div>
          <p className="text-xs text-on-surface-variant">여기에 놓으면 순서가 바뀝니다</p>
        </div>
      )}

      {isDragging && (
        <div className="absolute inset-0 z-20 flex items-center justify-center p-4 pointer-events-none text-xs text-on-surface-variant bg-surface-container-low/80">
          이동 중...
        </div>
      )}

      <div
        draggable
        onDragStart={(e) => onDragStart(e, widget.id)}
        onDragEnd={onDragEnd}
        className={`px-3.5 py-2.5 border-b border-outline-variant/70 flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing select-none hover:bg-surface-container-low/50 transition-colors ${
          isDragging ? "opacity-0 pointer-events-none" : ""
        }`}
        title="상단 바를 드래그해 순서를 바꿀 수 있습니다"
      >
        <div className="flex items-center gap-2 min-w-0">
          <GripVertical
            size={13}
            className="text-on-surface-variant/45 group-hover:text-on-surface-variant transition-colors shrink-0"
          />
          <WidgetIcon id={widget.id} />
          <h2 className="text-[13px] font-bold text-on-surface truncate">
            {widget.title}
          </h2>
        </div>

        <div
          className="flex items-center gap-1 shrink-0"
          draggable={false}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onMove(widget.id, "up");
            }}
            disabled={widgetIdx === 0}
            className="p-1 rounded text-on-surface-variant/70 hover:text-on-surface hover:bg-surface-container-low disabled:opacity-20 cursor-pointer disabled:cursor-not-allowed transition-colors"
            title="이전 위치로 이동"
            aria-label="이전 위치로 이동"
          >
            <ChevronUp size={13} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onMove(widget.id, "down");
            }}
            disabled={widgetIdx === totalVisible - 1}
            className="p-1 rounded text-on-surface-variant/70 hover:text-on-surface hover:bg-surface-container-low disabled:opacity-20 cursor-pointer disabled:cursor-not-allowed transition-colors"
            title="다음 위치로 이동"
            aria-label="다음 위치로 이동"
          >
            <ChevronDown size={13} />
          </button>
          <Link
            href={getWidgetLink(widget.id)}
            className="text-xs font-medium text-primary hover:underline px-1"
          >
            전체
          </Link>
          <button
            type="button"
            onClick={() => onHide(widget.id)}
            className="p-1 rounded text-on-surface-variant/70 hover:text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer"
            title="위젯 숨기기"
            aria-label="위젯 숨기기"
          >
            <X size={13} />
          </button>
        </div>
      </div>

      <div
        className={`p-3.5 flex-1 min-h-0 flex flex-col text-sm text-on-surface select-text cursor-auto overflow-hidden ${
          isDragging ? "opacity-0 pointer-events-none" : ""
        }`}
      >
        {children}
      </div>
    </section>
  );
}
