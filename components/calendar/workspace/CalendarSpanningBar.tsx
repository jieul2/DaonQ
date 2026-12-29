"use client";

import React from "react";
import {
  CalendarEvent,
  DayCellData,
  getEventColorStyles,
  getLocalDateKey,
  getDaysDiff,
  getEventTimeDisplay,
} from "../calendarTypes";
import type {
  CalendarContextTarget,
  DragPreviewState,
  SkeletonSegment,
  SpanningTrackSegment,
} from "./types";

interface CalendarDragSkeletonBarProps {
  skeletonSeg: SkeletonSegment;
  dragPreview: DragPreviewState | null;
}

export function CalendarDragSkeletonBar({
  skeletonSeg,
  dragPreview,
}: CalendarDragSkeletonBarProps) {
  return (
    <div className="grid grid-cols-7 gap-0 w-full h-[21px] relative pointer-events-none">
      <div
        style={{
          gridColumnStart: skeletonSeg.startCol,
          gridColumnEnd: skeletonSeg.endCol + 1,
        }}
        className="px-[2px] h-full relative"
      >
        <div
          className={`w-full h-full flex items-center justify-between text-[11px] font-medium border border-dashed border-primary/70 bg-primary/10 text-primary px-1.5 ${
            skeletonSeg.isContinuationFromPrev ? "rounded-l-none border-l-0" : "rounded-l-[3px]"
          } ${
            skeletonSeg.isContinuationToNext ? "rounded-r-none border-r-0" : "rounded-r-[3px]"
          }`}
        >
          <span className="truncate">{dragPreview?.title}</span>
          <span className="text-[11px] tabular-nums shrink-0 ml-1 opacity-80">
            {dragPreview?.startKey ? dragPreview.startKey.slice(5) : ""}–
            {dragPreview?.endKey ? dragPreview.endKey.slice(5) : ""}
          </span>
        </div>
      </div>
    </div>
  );
}

interface CalendarSpanningBarProps {
  seg: SpanningTrackSegment;
  weekDays: DayCellData[];
  isDark: boolean;
  isThisResizing: boolean;
  resizingEdge: "start" | "end";
  isThisDragging: boolean;
  interactionDisabled: boolean;
  onDragStart: (
    e: React.DragEvent,
    event: CalendarEvent,
    grabDateKey?: string
  ) => void;
  onDragEnd: () => void;
  onOpenEditModal: (event: CalendarEvent) => void;
  onResizeStart: (
    e: React.MouseEvent,
    event: CalendarEvent,
    edge?: "start" | "end"
  ) => void;
  onOpenContextMenu: (
    e: React.MouseEvent,
    target: CalendarContextTarget
  ) => void;
}

export function CalendarSpanningBar({
  seg,
  weekDays,
  isDark,
  isThisResizing,
  isThisDragging,
  interactionDisabled,
  onDragStart,
  onDragEnd,
  onOpenEditModal,
  onResizeStart,
  onOpenContextMenu,
}: CalendarSpanningBarProps) {
  const styles = getEventColorStyles(seg.evt.color, isDark);

  if (isThisResizing) {
    const curDuration = Math.max(
      1,
      getDaysDiff(getLocalDateKey(seg.evt.startDate), getLocalDateKey(seg.evt.endDate)) + 1
    );

    return (
      <div
        style={{
          gridColumnStart: seg.startCol,
          gridColumnEnd: seg.endCol + 1,
        }}
        className="px-[2px] h-full relative pointer-events-none z-20"
      >
        <div
          className={`w-full h-full flex items-center justify-between text-[11px] font-medium border border-dashed border-primary/70 bg-primary/10 text-primary px-1.5 ${
            seg.isContinuationFromPrev ? "rounded-l-none border-l-0" : "rounded-l-[3px]"
          } ${
            seg.isContinuationToNext ? "rounded-r-none border-r-0" : "rounded-r-[3px]"
          }`}
        >
          <span className="truncate">{seg.evt.title}</span>
          <span className="tabular-nums shrink-0 ml-1 opacity-80">{curDuration}일</span>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        gridColumnStart: seg.startCol,
        gridColumnEnd: seg.endCol + 1,
      }}
      className={`px-[2px] h-full relative ${
        interactionDisabled ? "pointer-events-none" : "pointer-events-auto"
      }`}
    >
      <div
        draggable
        onDragStart={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const fraction = Math.max(0, Math.min(0.999, (e.clientX - rect.left) / rect.width));
          const colSpan = seg.endCol - seg.startCol + 1;
          const colOffset = Math.floor(fraction * colSpan);
          const grabIdx = seg.startCol - 1 + colOffset;
          onDragStart(e, seg.evt, weekDays[grabIdx]?.dateKey);
        }}
        onDragEnd={onDragEnd}
        onClick={(e) => {
          e.stopPropagation();
          onOpenEditModal(seg.evt);
        }}
        onContextMenu={(e) =>
          onOpenContextMenu(e, {
            kind: "event",
            event: seg.evt,
          })
        }
        style={{
          backgroundColor: styles.bgRgba,
          borderLeftColor: !seg.isContinuationFromPrev ? styles.accentColor : "transparent",
          color: styles.textColor,
        }}
        className={`group/bar relative w-full h-full flex items-center justify-between text-[11px] font-medium select-none cursor-grab active:cursor-grabbing hover:brightness-95 dark:hover:brightness-110 transition-[filter,opacity] z-10 ${
          seg.isContinuationFromPrev
            ? "rounded-l-none pl-1"
            : "rounded-l-[2px] border-l-[2.5px] pl-1.5"
        } ${
          seg.isContinuationToNext ? "rounded-r-none pr-1" : "rounded-r-[3px] pr-1.5"
        } ${isThisDragging ? "opacity-25" : "opacity-100"}`}
        title={`${seg.evt?.title || "일정"} (${
          seg.evt?.allDay ? "종일" : getEventTimeDisplay(seg.evt, true).timeText
        })`}
      >
        {!seg.isContinuationFromPrev && (
          <div
            onMouseDown={(e) => onResizeStart(e, seg.evt, "start")}
            className="absolute left-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-black/10 dark:hover:bg-white/25 opacity-0 group-hover/bar:opacity-100 transition-opacity z-10"
            title="시작일 조절"
          />
        )}

        <div className="flex items-center gap-1 min-w-0 truncate">
          {!seg.isContinuationFromPrev && !seg.evt.allDay && (
            <span className="tabular-nums text-[11px] opacity-70 shrink-0 leading-none">
              {getEventTimeDisplay(seg.evt, false).timeText}
            </span>
          )}
          <span className="truncate leading-none font-medium">{seg.evt.title}</span>
        </div>

        {!seg.isContinuationToNext && (
          <div
            onMouseDown={(e) => onResizeStart(e, seg.evt, "end")}
            className="absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-black/10 dark:hover:bg-white/25 opacity-0 group-hover/bar:opacity-100 transition-opacity z-10"
            title="종료일 조절"
          />
        )}
      </div>
    </div>
  );
}
