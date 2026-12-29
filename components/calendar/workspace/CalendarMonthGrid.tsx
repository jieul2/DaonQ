"use client";

import React from "react";
import { Plus } from "lucide-react";
import {
  CalendarEvent,
  DayCellData,
  getLocalDateKey,
} from "../calendarTypes";
import { DayNumber } from "../core/DayNumber";
import { WeekdayRow } from "../core/WeekdayRow";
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
    <div className="bg-surface-container-lowest border border-outline-variant/80 rounded-lg overflow-x-auto scrollbar-thin">
      <div className="min-w-[640px] md:min-w-0 flex flex-col">
        <WeekdayRow />

        <div className="divide-y divide-outline-variant/65">
          {weeks.map((weekDays, weekIdx) => {
            const { trackCount, segments } = computeWeekSpanningTracks(
              weekDays,
              effectiveEvents
            );
            const skeletonSeg = computeSkeletonSegment(dragPreview, weekDays);

            return (
              <div
                key={weekIdx}
                className="relative min-h-[112px] sm:min-h-[128px] flex flex-col"
              >
                {/* 배경 일자 격자 */}
                <div className="absolute inset-0 grid grid-cols-7 divide-x divide-outline-variant/65 pointer-events-none">
                  {weekDays.map((day) => {
                    const isToday = day.dateKey === todayKey;
                    const isOver = dragOverDate === day.dateKey;
                    const isSelected = selectedDateKey === day.dateKey;

                    const curResizeStart =
                      resizePreviewStartDate ||
                      (resizingEvent ? getLocalDateKey(resizingEvent.startDate) : "");
                    const curResizeEnd =
                      resizePreviewEndDate ||
                      (resizingEvent ? getLocalDateKey(resizingEvent.endDate) : "");
                    const isResizeTarget = Boolean(
                      resizingEvent &&
                        curResizeStart &&
                        curResizeEnd &&
                        day.dateKey >= curResizeStart &&
                        day.dateKey <= curResizeEnd
                    );

                    const isWeekend = day.dayOfWeek === 5 || day.dayOfWeek === 6;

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
                        className={`h-full p-1.5 pointer-events-auto transition-colors cursor-pointer group flex flex-col ${
                          isOver
                            ? "bg-primary/[0.08]"
                            : isResizeTarget
                            ? "bg-primary/[0.05]"
                            : isSelected
                            ? "bg-primary/[0.04]"
                            : !day.isCurrentMonth
                            ? "bg-surface-container-low/35"
                            : isWeekend
                            ? "bg-surface-container-low/20 hover:bg-surface-container-low/50"
                            : "hover:bg-surface-container-low/45"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <DayNumber
                            day={day.dayNumber}
                            dayOfWeek={day.dayOfWeek}
                            isToday={isToday}
                            isSelected={isSelected}
                            isCurrentMonth={day.isCurrentMonth}
                            size="md"
                          />

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenCreateModal(day.date);
                            }}
                            aria-label={`${day.dateKey} 일정 추가`}
                            className="opacity-0 group-hover:opacity-100 p-0.5 rounded text-on-surface-variant hover:text-primary hover:bg-primary/10 cursor-pointer transition-opacity"
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* 연속 바 오버레이 */}
                <div className="relative pt-8 pb-1.5 flex flex-col gap-[3px] pointer-events-none">
                  {skeletonSeg && (
                    <CalendarDragSkeletonBar
                      skeletonSeg={skeletonSeg}
                      dragPreview={dragPreview}
                    />
                  )}

                  {Array.from({ length: trackCount }).map((_, trackIdx) => {
                    const trackSegments = segments.filter((s) => s.trackIndex === trackIdx);
                    if (trackSegments.length === 0) return null;

                    return (
                      <div
                        key={trackIdx}
                        className="grid grid-cols-7 gap-0 w-full h-[21px] relative pointer-events-none"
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
                              interactionDisabled={Boolean(draggingEvent || resizingEvent)}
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
