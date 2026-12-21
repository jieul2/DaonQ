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
    <div className="grid grid-cols-7 gap-0 w-full h-5 sm:h-5.5 relative pointer-events-none mb-1">
      <div
        style={{
          gridColumnStart: skeletonSeg.startCol,
          gridColumnEnd: skeletonSeg.endCol + 1,
        }}
        className="px-0.5 h-full relative"
      >
        <div
          className={`w-full h-full flex items-center justify-between text-[10px] sm:text-[11px] font-medium border border-dashed border-on-surface-variant/45 bg-surface-container-high/80 dark:bg-surface-container-high/90 text-on-surface shadow-xs backdrop-blur-[2px] ${
            skeletonSeg.isContinuationFromPrev
              ? "rounded-l-none border-l-0 pl-1"
              : "rounded-l-md border-l-2 pl-1.5"
          } ${
            skeletonSeg.isContinuationToNext
              ? "rounded-r-none border-r-0 pr-1"
              : "rounded-r-md pr-1.5"
          }`}
        >
          <div className="flex items-center gap-1 min-w-0 truncate">
            {skeletonSeg.isContinuationFromPrev ? (
              <span className="text-[9px] text-on-surface-variant">◀</span>
            ) : (
              <span className="w-1.5 h-1.5 rounded-full bg-on-surface-variant/60 shrink-0" />
            )}
            <span className="truncate">{dragPreview?.title}</span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <span className="px-1.5 py-0.5 rounded text-[9px] font-medium font-mono bg-surface-container-lowest/90 text-on-surface-variant border border-outline-variant/70 shrink-0">
              {dragPreview?.startKey ? dragPreview.startKey.slice(5) : ""} ~{" "}
              {dragPreview?.endKey ? dragPreview.endKey.slice(5) : ""}
            </span>
            {skeletonSeg.isContinuationToNext && (
              <span className="text-[9px] text-on-surface-variant">▶</span>
            )}
          </div>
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
  resizingEdge,
  isThisDragging,
  interactionDisabled,
  onDragStart,
  onDragEnd,
  onOpenEditModal,
  onResizeStart,
  onOpenContextMenu,
}: CalendarSpanningBarProps) {
  const styles = getEventColorStyles(seg.evt.color, isDark);

  // 리사이즈 중인 이벤트: 실시간 고대비 점선 스켈레톤 바
  if (isThisResizing) {
    const isStartEdge = resizingEdge === "start";
    const curStartKey = getLocalDateKey(seg.evt.startDate);
    const curEndKey = getLocalDateKey(seg.evt.endDate);
    const curDuration = Math.max(1, getDaysDiff(curStartKey, curEndKey) + 1);

    return (
      <div
        style={{
          gridColumnStart: seg.startCol,
          gridColumnEnd: seg.endCol + 1,
        }}
        className="px-0.5 h-full relative pointer-events-none z-20"
      >
        <div
          className={`w-full h-full flex items-center justify-between text-[10px] sm:text-[11px] font-medium border border-dashed border-on-surface-variant/45 bg-surface-container-high/80 dark:bg-surface-container-high/90 text-on-surface shadow-xs backdrop-blur-[2px] ${
            seg.isContinuationFromPrev
              ? "rounded-l-none border-l-0 pl-1"
              : "rounded-l-md border-l-2 pl-1.5"
          } ${
            seg.isContinuationToNext
              ? "rounded-r-none border-r-0 pr-1"
              : "rounded-r-md pr-1.5"
          }`}
        >
          <div className="flex items-center gap-1 min-w-0 truncate">
            {seg.isContinuationFromPrev ? (
              <span className="text-[9px] text-on-surface-variant">◀</span>
            ) : (
              <span className="w-1.5 h-1.5 rounded-full bg-on-surface-variant/60 shrink-0" />
            )}
            <span className="truncate">{seg.evt.title}</span>
            <span className="text-[9px] font-medium text-on-surface-variant shrink-0 hidden sm:inline">
              ({isStartEdge ? "시작일 조절" : "종료일 조절"})
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <span className="px-1.5 py-0.5 rounded text-[9px] font-medium font-mono bg-surface-container-lowest/90 text-on-surface-variant border border-outline-variant/70 shrink-0">
              {curDuration}일 ({curStartKey ? curStartKey.slice(5) : ""}~
              {curEndKey ? curEndKey.slice(5) : ""})
            </span>
            {seg.isContinuationToNext && (
              <span className="text-[9px] text-on-surface-variant">▶</span>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 일반 및 드래그 중인 이벤트 바
  return (
    <div
      style={{
        gridColumnStart: seg.startCol,
        gridColumnEnd: seg.endCol + 1,
      }}
      className={`px-0.5 h-full relative ${
        interactionDisabled ? "pointer-events-none" : "pointer-events-auto"
      }`}
    >
      <div
        draggable
        onDragStart={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const fraction = Math.max(
            0,
            Math.min(0.999, (e.clientX - rect.left) / rect.width)
          );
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
          borderColor: styles.borderRgba,
          borderLeftColor: !seg.isContinuationFromPrev
            ? styles.accentColor
            : styles.borderRgba,
          color: styles.textColor,
        }}
        className={`group/bar relative w-full h-full flex items-center justify-between text-[11px] sm:text-[11.5px] font-semibold select-none cursor-grab active:cursor-grabbing hover:brightness-105 hover:shadow-xs transition-all duration-150 ease-out border shadow-2xs ${
          seg.isContinuationFromPrev
            ? "rounded-l-none border-l-0 pl-1"
            : "rounded-l-md border-l-[3.5px] pl-1.5"
        } ${
          seg.isContinuationToNext
            ? "rounded-r-none border-r-0 pr-1"
            : "rounded-r-md pr-1.5"
        } ${isThisDragging ? "opacity-25 border-dashed scale-95" : "opacity-100"}`}
        title={`${seg.evt?.title || "일정"} (${
          seg.evt?.allDay
            ? "종일"
            : getEventTimeDisplay(seg.evt, true).timeText
        }, ${(getLocalDateKey(seg.evt?.startDate) || "").slice(5)} ~ ${(
          getLocalDateKey(seg.evt?.endDate) || ""
        ).slice(5)}) - 드래그하여 이동 또는 양 끝을 조절할 수 있습니다`}
      >
        {!seg.isContinuationFromPrev && (
          <div
            onMouseDown={(e) => onResizeStart(e, seg.evt, "start")}
            className="absolute left-0 top-0 bottom-0 w-2.5 cursor-ew-resize hover:bg-black/15 dark:hover:bg-white/30 rounded-l-xs opacity-0 group-hover/bar:opacity-100 transition-opacity z-10"
            title="시작일 드래그 조절"
          />
        )}

        <div className="flex items-center gap-1.5 min-w-0 truncate">
          {seg.isContinuationFromPrev ? (
            <span className="text-[9px] font-bold opacity-75 shrink-0">◀</span>
          ) : (
            <>
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0 shadow-2xs"
                style={{ backgroundColor: styles.accentColor }}
              />
              {seg.evt.allDay ? (
                <span className="text-[9px] font-bold px-1 py-0.2 rounded bg-black/10 dark:bg-white/15 shrink-0 leading-tight opacity-90">
                  종일
                </span>
              ) : (
                <span className="font-mono text-[9.5px] font-bold px-1 py-0.2 rounded bg-black/10 dark:bg-white/15 shrink-0 leading-tight opacity-95">
                  {getEventTimeDisplay(seg.evt, false).timeText}
                </span>
              )}
            </>
          )}
          <span className="truncate leading-none">{seg.evt.title}</span>
        </div>

        {seg.isContinuationToNext && (
          <span className="text-[9px] font-bold opacity-75 shrink-0 ml-1">
            ▶
          </span>
        )}

        {!seg.isContinuationToNext && (
          <div
            onMouseDown={(e) => onResizeStart(e, seg.evt, "end")}
            className="absolute right-0 top-0 bottom-0 w-2.5 cursor-ew-resize hover:bg-black/15 dark:hover:bg-white/30 rounded-r-xs opacity-0 group-hover/bar:opacity-100 transition-opacity z-10"
            title="종료일 드래그 조절"
          />
        )}
      </div>
    </div>
  );
}
