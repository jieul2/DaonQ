"use client";

import React, { RefObject, useEffect } from "react";
import {
  MessageSquare,
  Pencil,
  Plus,
  Search,
  ZoomIn,
  ZoomOut,
  X,
} from "lucide-react";
import { ProjectRoadmap, RoadmapItem } from "@/lib/roadmapTypes";
import { ScrollArea } from "@/components/ui/ScrollArea";
import { DEFAULT_BAR_COLOR, RoadmapContextTarget, TimelineDay, WeekGroup } from "./types";
import { computeBarPosition, formatShortDate } from "./timelineUtils";

interface GanttTimelineProps {
  roadmap: ProjectRoadmap;
  filteredItems: RoadmapItem[];
  itemSearchQuery: string;
  onItemSearchChange: (value: string) => void;
  timelineDays: TimelineDay[];
  weeksGroup: WeekGroup[];
  dayWidth: number;
  onDayWidthChange: (updater: (w: number) => number) => void;
  isDark: boolean;
  readOnly?: boolean;
  timelineScrollRef: RefObject<HTMLDivElement | null>;
  resizingItemId: string | null;
  resizePreviewStartDate: string | null;
  resizePreviewEndDate: string | null;
  draggingItemId: string | null;
  dragPreviewStartDate: string | null;
  dragPreviewEndDate: string | null;
  isDraggingActive: boolean;
  onBarMouseDown: (e: React.MouseEvent, item: RoadmapItem) => void;
  onResizeStart: (e: React.MouseEvent, item: RoadmapItem, edge: "start" | "end") => void;
  shouldSuppressClick: () => boolean;
  onOpenComments: (itemId: string) => void;
  onOpenEditItem: (item: RoadmapItem) => void;
  onOpenCreateItem: () => void;
  onOpenContextMenu: (e: React.MouseEvent, target: RoadmapContextTarget) => void;
}

export function GanttTimeline({
  roadmap,
  filteredItems,
  itemSearchQuery,
  onItemSearchChange,
  timelineDays,
  weeksGroup,
  dayWidth,
  onDayWidthChange,
  isDark,
  readOnly = false,
  timelineScrollRef,
  resizingItemId,
  resizePreviewStartDate,
  resizePreviewEndDate,
  draggingItemId,
  dragPreviewStartDate,
  dragPreviewEndDate,
  isDraggingActive,
  onBarMouseDown,
  onResizeStart,
  shouldSuppressClick,
  onOpenComments,
  onOpenEditItem,
  onOpenCreateItem,
  onOpenContextMenu,
}: GanttTimelineProps) {
  const todayIdx = timelineDays.findIndex((d) => d.isToday);
  const totalGridWidth = timelineDays.length * dayWidth;

  // 글로벌 워크스페이스 표준: Ctrl + Wheel 로 타임라인 줌 조절
  useEffect(() => {
    const el = timelineScrollRef.current;
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      e.stopPropagation();
      const delta = e.deltaY < 0 ? 4 : -4;
      onDayWidthChange((w) => Math.max(24, Math.min(72, w + delta)));
    };
    el.addEventListener("wheel", handleWheel, { passive: false, capture: true });
    return () => el.removeEventListener("wheel", handleWheel, { capture: true });
  }, [timelineScrollRef, onDayWidthChange]);

  return (
    <div className="rounded-lg border border-outline-variant bg-surface-container-lowest overflow-hidden flex flex-col">
      <ScrollArea ref={timelineScrollRef} orientation="both" maxHeight="640px">
        <div
          className={`min-w-max flex flex-col ${
            isDraggingActive ? "select-none cursor-grabbing" : ""
          }`}
        >
          {/* 상단 주차 / 날짜 헤더 */}
          <div className="flex border-b border-outline-variant bg-surface-container-low sticky top-0 z-20">
            <div
              data-roadmap-left-col
              className="w-52 sm:w-60 px-4 py-2.5 border-r border-outline-variant bg-surface-container-low sticky left-0 z-30 shrink-0 flex items-center justify-between text-xs font-medium text-on-surface-variant"
            >
              <span>일정 항목</span>
              <span className="tabular-nums">{filteredItems.length}개</span>
            </div>

            <div className="flex flex-col" style={{ width: totalGridWidth }}>
              <div className="flex border-b border-outline-variant/70 text-[11px] font-medium text-on-surface-variant tabular-nums">
                {weeksGroup.map((w, idx) => (
                  <div
                    key={idx}
                    style={{ width: w.count * dayWidth }}
                    className="px-1.5 py-1.5 border-r border-outline-variant/50 truncate text-center shrink-0"
                  >
                    {w.label}
                  </div>
                ))}
              </div>

              <div className="flex text-xs tabular-nums">
                {timelineDays.map((day) => (
                  <div
                    key={day.dateStr}
                    style={{ width: dayWidth }}
                    className={`py-1.5 text-center border-r border-outline-variant/30 flex flex-col items-center justify-center shrink-0 ${
                      day.isToday
                        ? "bg-primary/12 text-primary font-semibold"
                        : day.dayOfWeek === "일"
                        ? "text-error/80"
                        : day.isWeekend
                        ? "text-on-surface-variant/75 bg-surface-container/40"
                        : "text-on-surface-variant"
                    }`}
                  >
                    <span className="text-[11px] leading-tight opacity-80">{day.dayOfWeek}</span>
                    <span className="text-xs font-medium leading-tight">{day.dayNum}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 본문 */}
          <div
            onContextMenu={(e) => onOpenContextMenu(e, { kind: "board" })}
            className="divide-y divide-outline-variant/60"
          >
            {roadmap.items.length === 0 ? (
              <div className="py-16 px-6 flex flex-col items-center justify-center text-center gap-2 text-on-surface-variant">
                <p className="text-sm font-medium text-on-surface">
                  등록된 세부 일정이 없습니다.
                </p>
                <p className="text-xs">
                  이 프로젝트에서 언제 무엇을 할지 항목을 추가해 보세요.
                </p>
                {!readOnly && (
                  <button
                    type="button"
                    onClick={onOpenCreateItem}
                    className="mt-1 ui-button inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer"
                  >
                    <Plus size={14} />
                    <span>첫 일정 추가</span>
                  </button>
                )}
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="py-14 px-6 flex flex-col items-center justify-center text-center gap-2 text-on-surface-variant">
                <Search size={18} className="opacity-50" />
                <p className="text-sm font-medium text-on-surface">
                  &apos;{itemSearchQuery}&apos; 검색 결과가 없습니다.
                </p>
                <button
                  type="button"
                  onClick={() => onItemSearchChange("")}
                  className="text-xs text-primary font-medium hover:underline cursor-pointer"
                >
                  검색 초기화
                </button>
              </div>
            ) : (
              filteredItems.map((item) => {
                const isThisResizing = resizingItemId === item.id;
                const isThisDragging = draggingItemId === item.id && isDraggingActive;

                const effectiveStart =
                  isThisResizing && resizePreviewStartDate
                    ? resizePreviewStartDate
                    : item.startDate;
                const effectiveEnd =
                  isThisResizing && resizePreviewEndDate ? resizePreviewEndDate : item.endDate;

                const barPos = computeBarPosition(
                  timelineDays,
                  dayWidth,
                  effectiveStart,
                  effectiveEnd
                );
                const skeletonPos =
                  isThisDragging && dragPreviewStartDate && dragPreviewEndDate
                    ? computeBarPosition(
                        timelineDays,
                        dayWidth,
                        dragPreviewStartDate,
                        dragPreviewEndDate
                      )
                    : null;

                const baseColor = item.color || DEFAULT_BAR_COLOR;
                const isSingleDay = effectiveStart === effectiveEnd;

                return (
                  <div
                    key={item.id}
                    onContextMenu={(e) => onOpenContextMenu(e, { kind: "item", item })}
                    className="flex items-center h-11 hover:bg-surface-container-low/50 transition-colors group"
                  >
                    {/* 고정 좌측 항목명 열 */}
                    <div className="w-52 sm:w-60 px-3.5 h-full flex items-center justify-between gap-1.5 border-r border-outline-variant bg-surface-container-lowest group-hover:bg-surface-container-low sticky left-0 z-20 shrink-0 transition-colors">
                      <button
                        type="button"
                        onClick={() => onOpenComments(item.id)}
                        className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                        title={`${item.title} (${formatShortDate(item.startDate)} – ${formatShortDate(item.endDate)})`}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: baseColor }}
                        />
                        <span className="text-sm font-medium text-on-surface group-hover:text-primary truncate transition-colors">
                          {item.title}
                        </span>
                      </button>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onOpenComments(item.id)}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] text-on-surface-variant hover:text-primary hover:bg-surface-container tabular-nums cursor-pointer"
                          title="댓글 보기"
                        >
                          <MessageSquare size={12} />
                          <span>{item.comments?.length || 0}</span>
                        </button>
                        {!readOnly && (
                          <button
                            type="button"
                            onClick={() => onOpenEditItem(item)}
                            className="p-1 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container cursor-pointer"
                            title="항목 수정"
                            aria-label="항목 수정"
                          >
                            <Pencil size={12} />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* 우측 타임라인 격자 + 간트 막대 */}
                    <div className="relative h-full shrink-0" style={{ width: totalGridWidth }}>
                      <div className="absolute inset-0 flex">
                        {timelineDays.map((day) => (
                          <div
                            key={day.dateStr}
                            data-roadmap-date={day.dateStr}
                            style={{ width: dayWidth }}
                            className={`h-full border-r border-outline-variant/25 shrink-0 ${
                              day.isToday
                                ? "bg-primary/[0.04]"
                                : day.isWeekend
                                ? "bg-surface-container/35"
                                : ""
                            }`}
                          />
                        ))}
                      </div>

                      {todayIdx !== -1 && (
                        <div
                          aria-hidden="true"
                          style={{ left: todayIdx * dayWidth + dayWidth / 2 }}
                          className="absolute top-0 bottom-0 w-px bg-primary/70 z-10 pointer-events-none"
                        />
                      )}

                      {isThisDragging && skeletonPos && (
                        <div
                          style={{
                            left: skeletonPos.left,
                            width: skeletonPos.width,
                          }}
                          className="absolute top-1/2 -translate-y-1/2 h-[26px] rounded-[4px] border border-dashed border-primary bg-primary/15 px-2 flex items-center justify-between gap-1.5 z-30 pointer-events-none text-xs text-primary font-medium"
                        >
                          <span className="truncate">{item.title}</span>
                          {skeletonPos.width > 95 && dragPreviewStartDate && dragPreviewEndDate && (
                            <span className="text-[11px] tabular-nums shrink-0 opacity-85">
                              {dragPreviewStartDate.slice(5)}–{dragPreviewEndDate.slice(5)}
                            </span>
                          )}
                        </div>
                      )}

                      {barPos && (
                        <div
                          onMouseDown={(e) => onBarMouseDown(e, item)}
                          onClick={() => {
                            if (shouldSuppressClick()) return;
                            onOpenComments(item.id);
                          }}
                          style={{
                            left: barPos.left,
                            width: barPos.width,
                            backgroundColor: isDark ? `${baseColor}36` : `${baseColor}1c`,
                            borderLeft: `3px solid ${baseColor}`,
                          }}
                          className={`group/bar absolute top-1/2 -translate-y-1/2 h-[26px] rounded-r-[4px] px-2 flex items-center justify-between gap-1 text-xs transition-opacity z-10 select-none ${
                            readOnly ? "cursor-pointer" : "cursor-grab active:cursor-grabbing"
                          } ${isThisDragging ? "opacity-30 pointer-events-none" : "hover:brightness-95 dark:hover:brightness-110"} ${
                            isDark ? "text-on-surface" : "text-on-surface"
                          }`}
                          title={`${item.title} (${formatShortDate(effectiveStart)} – ${formatShortDate(effectiveEnd)})`}
                        >
                          {!readOnly && (
                            <div
                              onMouseDown={(e) => onResizeStart(e, item, "start")}
                              className="absolute left-0 top-0 bottom-0 w-2 cursor-ew-resize opacity-0 group-hover/bar:opacity-100 hover:bg-primary/25 transition-opacity z-20"
                              title="시작일 조절"
                            />
                          )}

                          <span
                            className={`truncate font-medium leading-none pointer-events-none ${
                              isSingleDay ? "w-full text-center" : ""
                            }`}
                          >
                            {item.title}
                          </span>

                          {!readOnly && (
                            <div
                              onMouseDown={(e) => onResizeStart(e, item, "end")}
                              className="absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize opacity-0 group-hover/bar:opacity-100 hover:bg-primary/25 transition-opacity z-20"
                              title="종료일 조절"
                            />
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}

            {/* 하단 항목 추가 행 */}
            {!readOnly && roadmap.items.length > 0 && (
              <div className="flex items-center h-10 bg-surface-container-low/30">
                <div className="w-52 sm:w-60 px-3.5 h-full flex items-center border-r border-outline-variant bg-surface-container-lowest sticky left-0 z-20 shrink-0">
                  <button
                    type="button"
                    onClick={onOpenCreateItem}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline cursor-pointer"
                  >
                    <Plus size={13} />
                    <span>일정 추가</span>
                  </button>
                </div>
                <div style={{ width: totalGridWidth }} className="h-full shrink-0" />
              </div>
            )}
          </div>
        </div>
      </ScrollArea>

      {/* 하단 미니멀 컨트롤 바 (줌 안내 + 빠른 검색 해제) */}
      <div className="px-3.5 py-2 border-t border-outline-variant bg-surface-container-low/50 flex items-center justify-between gap-2 text-[11px] text-on-surface-variant">
        <span className="truncate">
          {readOnly
            ? "읽기 전용 타임라인"
            : "막대를 끌어 일정을 옮기거나 양끝을 잡아 기간을 늘릴 수 있습니다. (Ctrl + 휠 줌)"}
        </span>
        <div className="flex items-center gap-1 shrink-0">
          {itemSearchQuery && (
            <button
              type="button"
              onClick={() => onItemSearchChange("")}
              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded hover:bg-surface-container text-primary cursor-pointer mr-1"
            >
              <X size={11} />
              <span>검색 해제</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onDayWidthChange((w) => Math.max(24, w - 6))}
            aria-label="타임라인 축소"
            className="p-1 rounded hover:bg-surface-container text-on-surface-variant hover:text-on-surface cursor-pointer"
          >
            <ZoomOut size={13} />
          </button>
          <span className="tabular-nums w-9 text-center">{dayWidth}px</span>
          <button
            type="button"
            onClick={() => onDayWidthChange((w) => Math.min(72, w + 6))}
            aria-label="타임라인 확대"
            className="p-1 rounded hover:bg-surface-container text-on-surface-variant hover:text-on-surface cursor-pointer"
          >
            <ZoomIn size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}
