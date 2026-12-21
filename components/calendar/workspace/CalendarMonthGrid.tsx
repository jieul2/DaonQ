"use client";

import React from "react";
import { Plus } from "lucide-react";
import {
  CalendarEvent,
  DayCellData,
  getLocalDateKey,
} from "../calendarTypes";
import {
  computeSkeletonSegment,
  computeWeekSpanningTracks,
} from "./calendarLayout";
import {
  CalendarDragSkeletonBar,
  CalendarSpanningBar,
} from "./CalendarSpanningBar";
import type { CalendarContextTarget, DragPreviewState } from "./types";

interface CalendarMonthGridProps {
  weeks: DayCellData[][];
  effectiveEvents: CalendarEvent[];
  todayKey: string;
  selectedDateKey: string | null;
  isDark: boolean;
  draggingEvent: CalendarEvent | null;
  dragOverDate: string | null;
  dragPreview: DragPreviewState | null;
  resizingEvent: CalendarEvent | null;
  resizingEdge: "start" | "end";
  resizePreviewStartDate: string | null;
  resizePreviewEndDate: string | null;
  onCellDragOver: (e: React.DragEvent, dateKey: string) => void;
  onCellDrop: (e: React.DragEvent, targetDateKey?: string) => void;
  onSelectDayCell: (day: DayCellData, elem: HTMLElement) => void;
  onOpenCreateModal: (date?: Date) => void;
  onOpenEditModal: (event: CalendarEvent) => void;
  onDragStart: (
    e: React.DragEvent,
    event: CalendarEvent,
    grabDateKey?: string
  ) => void;
  onDragEnd: () => void;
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

export function CalendarMonthGrid({
  weeks,
  effectiveEvents,
  todayKey,
  selectedDateKey,
  isDark,
  draggingEvent,
  dragOverDate,
  dragPreview,
  resizingEvent,
  resizingEdge,
  resizePreviewStartDate,
  resizePreviewEndDate,
  onCellDragOver,
  onCellDrop,
  onSelectDayCell,
  onOpenCreateModal,
  onOpenEditModal,
  onDragStart,
  onDragEnd,
  onResizeStart,
  onOpenContextMenu,
}: CalendarMonthGridProps) {
  return (
    <div className="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-x-auto scrollbar-thin">
      <div className="min-w-[620px] md:min-w-0 flex flex-col">
        {/* 요일 헤더: 월 ~ 일 */}
        <div className="grid grid-cols-7 border-b border-outline-variant bg-surface-container-low text-center text-sm font-semibold py-2.5 text-on-surface-variant">
          <span>월</span>
          <span>화</span>
          <span>수</span>
          <span>목</span>
          <span>금</span>
          <span className="text-blue-500">토</span>
          <span className="text-rose-500">일</span>
        </div>

        {/* 주(Week) 단위 세로 스택 컨테이너 */}
        <div className="divide-y divide-outline-variant">
          {weeks.map((weekDays, weekIdx) => {
            const { trackCount, segments } = computeWeekSpanningTracks(
              weekDays,
              effectiveEvents
            );
            const skeletonSeg = computeSkeletonSegment(dragPreview, weekDays);

            return (
              <div
                key={weekIdx}
                className="relative min-h-[110px] sm:min-h-[130px] flex flex-col justify-between"
              >
                {/* 배경 일자 격자 셀 (7열) - DND 드롭 및 클릭 감지 */}
                <div className="absolute inset-0 grid grid-cols-7 divide-x divide-outline-variant pointer-events-none">
                  {weekDays.map((day) => {
                    const isToday = day.dateKey === todayKey;
                    const isOver = dragOverDate === day.dateKey;
                    const isSelected = selectedDateKey === day.dateKey;

                    const curResizeStart =
                      resizePreviewStartDate ||
                      (resizingEvent
                        ? getLocalDateKey(resizingEvent.startDate)
                        : "");
                    const curResizeEnd =
                      resizePreviewEndDate ||
                      (resizingEvent
                        ? getLocalDateKey(resizingEvent.endDate)
                        : "");
                    const isResizeTarget = Boolean(
                      resizingEvent &&
                        curResizeStart &&
                        curResizeEnd &&
                        day.dateKey >= curResizeStart &&
                        day.dateKey <= curResizeEnd
                    );

                    return (
                      <div
                        key={day.dateKey}
                        data-date-key={day.dateKey}
                        onDragEnter={(e) => {
                          e.preventDefault();
                          onCellDragOver(e, day.dateKey);
                        }}
                        onDragOver={(e) => onCellDragOver(e, day.dateKey)}
                        onDrop={(e) => onCellDrop(e, day.dateKey)}
                        onClick={(e) => onSelectDayCell(day, e.currentTarget)}
                        onContextMenu={(e) =>
                          onOpenContextMenu(e, {
                            kind: "day",
                            date: day.date,
                            dateKey: day.dateKey,
                          })
                        }
                        className={`h-full p-1.5 sm:p-2 pointer-events-auto transition-colors cursor-pointer group flex flex-col justify-between ${
                          !day.isCurrentMonth
                            ? "opacity-35 bg-surface-container-low/20"
                            : "hover:bg-surface-container-low/40"
                        } ${
                          isSelected
                            ? "ring-1 ring-white/70 dark:ring-white/80 rounded-sm"
                            : ""
                        } ${
                          isOver
                            ? "bg-surface-container/70 ring-1 ring-outline-variant ring-inset"
                            : ""
                        } ${
                          isResizeTarget
                            ? "bg-surface-container/45 ring-1 ring-outline-variant/70 ring-inset"
                            : ""
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs leading-none">
                          <span
                            className={`font-mono text-xs font-medium ${
                              isToday
                                ? "w-5 h-5 rounded-full bg-primary text-on-primary flex items-center justify-center font-bold"
                                : day.dayOfWeek === 6
                                ? "text-rose-500"
                                : day.dayOfWeek === 5
                                ? "text-blue-500"
                                : "text-on-surface"
                            }`}
                          >
                            {day.dayNumber}
                          </span>

                          {isOver ? (
                            <span className="px-1.5 py-0.5 rounded bg-surface-container-highest text-on-surface border border-outline-variant text-[10px] font-medium shadow-2xs">
                              여기에 이동
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenCreateModal(day.date);
                              }}
                              className="opacity-0 group-hover:opacity-100 p-0.5 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container cursor-pointer transition-opacity"
                              title="일정 추가"
                            >
                              <Plus size={11} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* 전면 일정 오버레이 레이어 (가로 연속 바) */}
                <div className="relative pt-6 sm:pt-7 pb-1.5 px-0.5 flex flex-col gap-1 pointer-events-none">
                  {skeletonSeg && (
                    <CalendarDragSkeletonBar
                      skeletonSeg={skeletonSeg}
                      dragPreview={dragPreview}
                    />
                  )}

                  {Array.from({ length: trackCount }).map((_, trackIdx) => {
                    const trackSegments = segments.filter(
                      (s) => s.trackIndex === trackIdx
                    );
                    if (trackSegments.length === 0) return null;

                    return (
                      <div
                        key={trackIdx}
                        className="grid grid-cols-7 gap-0 w-full h-5 sm:h-5.5 relative pointer-events-none mb-1"
                      >
                        {trackSegments.map((seg) => {
                          const isThisResizing = Boolean(
                            resizingEvent && seg.evt._id === resizingEvent._id
                          );
                          const isThisDragging = Boolean(
                            draggingEvent && seg.evt._id === draggingEvent._id
                          );

                          return (
                            <CalendarSpanningBar
                              key={
                                isThisResizing
                                  ? `resizing-skeleton-${seg.evt._id}`
                                  : seg.evt._id || seg.evt.title
                              }
                              seg={seg}
                              weekDays={weekDays}
                              isDark={isDark}
                              isThisResizing={isThisResizing}
                              resizingEdge={resizingEdge}
                              isThisDragging={isThisDragging}
                              interactionDisabled={Boolean(
                                draggingEvent || resizingEvent
                              )}
                              onDragStart={onDragStart}
                              onDragEnd={onDragEnd}
                              onOpenEditModal={onOpenEditModal}
                              onResizeStart={onResizeStart}
                              onOpenContextMenu={onOpenContextMenu}
                            />
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
