"use client";

import React, { RefObject } from "react";
import {
  Calendar as CalendarIcon,
  Plus,
  MoreVertical,
  MessageSquare,
  X,
  ZoomIn,
  ZoomOut,
  Search,
} from "lucide-react";
import { ProjectRoadmap, RoadmapItem } from "@/lib/roadmapTypes";
import { ScrollArea } from "@/components/ui/ScrollArea";
import { RoadmapContextTarget, TimelineDay, WeekGroup } from "./types";
import { computeBarPosition } from "./timelineUtils";

interface GanttTimelineProps {
  roadmap: ProjectRoadmap;
  filteredItems: RoadmapItem[];
  itemSearchQuery: string;
  onItemSearchChange: (value: string) => void;
  timelineDays: TimelineDay[];
  weeksGroup: WeekGroup[];
  currentMonthStr: string;
  dayWidth: number;
  onDayWidthChange: (updater: (w: number) => number) => void;
  isDark: boolean;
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
  currentMonthStr,
  dayWidth,
  onDayWidthChange,
  isDark,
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
  return (
    <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-xs overflow-hidden flex flex-col">
      {/* 상단 월 표시 및 퀵 액션 (실시간 검색창 + 줌 컨트롤) */}
      <div className="px-5 py-3.5 bg-surface-container-low border-b border-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-sm sm:text-base font-bold text-on-surface font-mono">
            {currentMonthStr}
          </h2>
          <span className="text-xs text-on-surface-variant font-mono">
            ({filteredItems.length}
            {itemSearchQuery ? ` / ${roadmap.items.length}` : ""}개 로드맵 마일스톤)
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {/* 마일스톤 실시간 검색창 */}
          <div className="relative w-44 sm:w-56">
            <Search
              size={13}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
            />
            <input
              type="text"
              value={itemSearchQuery}
              onChange={(e) => onItemSearchChange(e.target.value)}
              placeholder="마일스톤 항목 검색..."
              className="w-full pl-7 pr-7 py-1.5 bg-surface-container-lowest border border-outline-variant rounded-lg text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary transition-all font-normal"
            />
            {itemSearchQuery && (
              <button
                type="button"
                onClick={() => onItemSearchChange("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface p-0.5 cursor-pointer"
                title="검색어 지우기"
              >
                <X size={12} />
              </button>
            )}
          </div>

          {/* 줌 컨트롤 */}
          <div className="flex items-center bg-surface-container-lowest p-1 rounded-xl border border-outline-variant">
            <button
              type="button"
              onClick={() => onDayWidthChange((w) => Math.max(32, w - 6))}
              className="p-1 text-on-surface-variant hover:text-on-surface rounded transition-colors cursor-pointer"
              title="축소"
            >
              <ZoomOut size={14} />
            </button>
            <span className="text-xs font-mono font-bold px-1.5 text-on-surface-variant">
              {dayWidth}px
            </span>
            <button
              type="button"
              onClick={() => onDayWidthChange((w) => Math.min(72, w + 6))}
              className="p-1 text-on-surface-variant hover:text-on-surface rounded transition-colors cursor-pointer"
              title="확대"
            >
              <ZoomIn size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* 간트 차트 스크롤 컨테이너 */}
      <ScrollArea ref={timelineScrollRef} orientation="both" maxHeight="620px">
        <div
          className={`min-w-max flex flex-col ${
            isDraggingActive ? "select-none cursor-grabbing" : ""
          }`}
        >
          {/* 헤더: 좌측 '항목' + 우측 주차/날짜 타임라인 */}
          <div className="flex border-b border-outline-variant bg-surface-container-low text-sm sticky top-0 z-20">
            <div className="w-56 sm:w-64 px-4 py-3 font-bold text-on-surface border-r border-outline-variant bg-surface-container-low shrink-0 flex items-center justify-between">
              <span className="text-sm font-bold text-on-surface">항목</span>
              <span className="text-xs text-on-surface-variant font-mono">댓글 수</span>
            </div>

            <div className="flex flex-col flex-1">
              <div className="flex border-b border-outline-variant/60 font-mono text-xs font-bold text-on-surface-variant">
                {weeksGroup.map((w, wIdx) => (
                  <div
                    key={wIdx}
                    style={{ width: w.count * dayWidth }}
                    className="px-2 py-1.5 border-r border-outline-variant/40 truncate text-center"
                  >
                    {w.label}
                  </div>
                ))}
              </div>

              <div className="flex font-mono text-xs">
                {timelineDays.map((day) => (
                  <div
                    key={day.dateStr}
                    style={{ width: dayWidth }}
                    className={`py-2 text-center border-r border-outline-variant/30 flex flex-col items-center justify-center shrink-0 ${
                      day.isToday
                        ? "bg-primary/15 text-primary font-bold"
                        : day.dayOfWeek === "일"
                        ? "text-destructive/80 font-semibold"
                        : "text-on-surface-variant font-medium"
                    }`}
                  >
                    <span className="text-[11px] font-medium opacity-80">{day.dayOfWeek}</span>
                    <span className="text-sm font-bold">{day.dayNum}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 바디: 항목 목록 및 타임라인 간트 바 */}
          <div
            onContextMenu={(e) => onOpenContextMenu(e, { kind: "board" })}
            className="divide-y divide-outline-variant/50 relative"
          >
            {/* 오늘 날짜 세로 레드 라인 인디케이터 */}
            {timelineDays.some((d) => d.isToday) && (
              <div
                style={{
                  left: `calc(${
                    timelineDays.findIndex((d) => d.isToday) * dayWidth + dayWidth / 2 + 224
                  }px)`,
                }}
                className="absolute top-0 bottom-0 w-0.5 bg-red-500 z-10 pointer-events-none"
              >
                <div className="w-2.5 h-2.5 rounded-full bg-red-500 -ml-1 -top-1 absolute" />
              </div>
            )}

            {/* 빈 상태 안내 */}
            {roadmap.items.length === 0 ? (
              <div className="py-14 flex flex-col items-center justify-center text-center gap-2 text-on-surface-variant bg-surface-container-lowest/50">
                <CalendarIcon className="w-8 h-8 text-on-surface-variant/40" />
                <p className="text-sm font-semibold text-on-surface">
                  등록된 프로젝트 일정이 없습니다
                </p>
                <p className="text-xs font-light">
                  좌측 하단이나 우측 상단의 &apos;+ 항목 추가&apos; 버튼을 눌러 일정을 등록해보세요.
                </p>
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="py-14 flex flex-col items-center justify-center text-center gap-2 text-on-surface-variant bg-surface-container-lowest/50">
                <Search className="w-8 h-8 text-on-surface-variant/40" />
                <p className="text-sm font-semibold text-on-surface">
                  &apos;{itemSearchQuery}&apos; 검색 결과가 없습니다
                </p>
                <button
                  type="button"
                  onClick={() => onItemSearchChange("")}
                  className="text-xs text-primary font-bold hover:underline cursor-pointer"
                >
                  검색어 초기화
                </button>
              </div>
            ) : null}

            {filteredItems.map((item) => {
              const isThisResizing = resizingItemId === item.id;
              const isThisDragging = draggingItemId === item.id && isDraggingActive;

              const effectiveStartDate =
                isThisResizing && resizePreviewStartDate
                  ? resizePreviewStartDate
                  : item.startDate;
              const effectiveEndDate =
                isThisResizing && resizePreviewEndDate ? resizePreviewEndDate : item.endDate;
              const barPos = computeBarPosition(
                timelineDays,
                dayWidth,
                effectiveStartDate,
                effectiveEndDate
              );
              const baseColor = item.color || "#0ea5e9";
              const isSingleDay = effectiveStartDate === effectiveEndDate;

              const skeletonBarPos =
                isThisDragging && dragPreviewStartDate && dragPreviewEndDate
                  ? computeBarPosition(
                      timelineDays,
                      dayWidth,
                      dragPreviewStartDate,
                      dragPreviewEndDate
                    )
                  : null;

              return (
                <div
                  key={item.id}
                  onContextMenu={(e) => onOpenContextMenu(e, { kind: "item", item })}
                  className="flex items-center hover:bg-surface-container-low/50 transition-colors group relative h-11"
                >
                  {/* 좌측 항목명 및 댓글 개수 뱃지 */}
                  <div className="w-56 sm:w-64 px-4 h-full flex items-center justify-between border-r border-outline-variant bg-surface-container-lowest shrink-0 z-10">
                    <button
                      type="button"
                      onClick={() => onOpenComments(item.id)}
                      className="font-bold text-sm text-on-surface hover:text-primary transition-colors truncate text-left cursor-pointer flex-1"
                      title="클릭 시 댓글 및 상세 확인"
                    >
                      {item.title}
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenComments(item.id)}
                        className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-primary transition-colors text-xs font-semibold cursor-pointer"
                        title="댓글 확인"
                      >
                        <MessageSquare size={13} />
                        <span>{item.comments.length}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenEditItem(item)}
                        className="p-1 text-on-surface-variant hover:text-on-surface rounded cursor-pointer"
                        title="항목 편집"
                      >
                        <MoreVertical size={15} />
                      </button>
                    </div>
                  </div>

                  {/* 우측 타임라인 바 영역 */}
                  <div className="flex-1 relative h-full flex items-center">
                    {/* 배경 일자 격자선 */}
                    <div className="absolute inset-0 flex pointer-events-none">
                      {timelineDays.map((day) => (
                        <div
                          key={day.dateStr}
                          data-roadmap-date={day.dateStr}
                          style={{ width: dayWidth }}
                          className={`h-full border-r border-outline-variant/20 shrink-0 pointer-events-auto ${
                            day.dayOfWeek === "일" || day.dayOfWeek === "토"
                              ? "bg-[repeating-linear-gradient(45deg,transparent,transparent_4px,rgba(255,255,255,0.03)_4px,rgba(255,255,255,0.03)_8px)] bg-surface-container-high/20"
                              : ""
                          }`}
                        />
                      ))}
                    </div>

                    {/* 드래그 이동 중 실시간 스켈레톤 와이어프레임 프리뷰 */}
                    {isThisDragging && skeletonBarPos && (
                      <div
                        style={{
                          left: `${skeletonBarPos.left}px`,
                          width: `${skeletonBarPos.width}px`,
                        }}
                        className="absolute h-[26px] rounded-xs shadow-md z-30 pointer-events-none px-2 flex items-center justify-between text-xs truncate border-2 border-dashed border-primary bg-primary/20 dark:bg-primary/30 text-primary ring-2 ring-primary/40 backdrop-blur-xs animate-pulse select-none font-bold"
                      >
                        <div className="flex items-center gap-1.5 min-w-0 truncate">
                          <span className="w-1.5 h-1.5 rounded-full bg-primary animate-ping shrink-0" />
                          <span className="truncate">{item.title}</span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0 ml-1.5">
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold font-mono bg-primary text-on-primary shrink-0 shadow-xs">
                            {dragPreviewStartDate ? dragPreviewStartDate.slice(5) : ""} ~{" "}
                            {dragPreviewEndDate ? dragPreviewEndDate.slice(5) : ""}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* 간트 바 (드래그 이동 & 양쪽 끝 리사이즈) */}
                    {barPos && (
                      <div
                        onMouseDown={(e) => onBarMouseDown(e, item)}
                        onClick={() => {
                          if (shouldSuppressClick()) return;
                          onOpenComments(item.id);
                        }}
                        style={{
                          left: `${barPos.left}px`,
                          width: `${barPos.width}px`,
                          backgroundColor: isDark ? `${baseColor}44` : `${baseColor}25`,
                          borderColor: isDark ? `${baseColor}99` : `${baseColor}cc`,
                          borderWidth: "1.5px",
                          borderStyle: isThisDragging ? "dashed" : "solid",
                          backdropFilter: "blur(2px)",
                        }}
                        className={`group/bar absolute h-[26px] rounded-xs shadow-xs px-2 flex items-center justify-between text-xs truncate cursor-grab active:cursor-grabbing hover:brightness-110 transition-all z-10 select-none ${
                          isThisDragging ? "opacity-30 scale-95 pointer-events-none" : ""
                        } ${isDark ? "text-white font-medium" : "text-slate-900 font-bold"}`}
                        title={`${item.title} (${effectiveStartDate} ~ ${effectiveEndDate}) - 드래그하여 일정 이동, 양쪽 끝을 드래그하여 기간 조절`}
                      >
                        <div
                          onMouseDown={(e) => onResizeStart(e, item, "start")}
                          className={`absolute left-0 top-0 bottom-0 w-2.5 cursor-ew-resize rounded-l-xs opacity-0 group-hover/bar:opacity-100 transition-opacity z-20 ${
                            isDark ? "hover:bg-white/40" : "hover:bg-black/20"
                          }`}
                          title="드래그하여 시작일 조절 (늘리기/줄이기)"
                        />

                        <span
                          className={`truncate text-xs font-semibold leading-none drop-shadow-xs pointer-events-none ${
                            isDark ? "text-white font-medium" : "text-slate-900 font-bold"
                          } ${isSingleDay ? "w-full text-center" : ""}`}
                        >
                          {item.title}
                        </span>

                        {!isSingleDay && barPos.width > 90 && item.comments.length > 0 && (
                          <span
                            className={`flex items-center gap-0.5 text-xs shrink-0 ml-1.5 font-mono pointer-events-none ${
                              isDark ? "text-white/80" : "text-slate-800 font-bold"
                            }`}
                          >
                            <MessageSquare size={11} className="shrink-0" />
                            <span>{item.comments.length}</span>
                          </span>
                        )}

                        <div
                          onMouseDown={(e) => onResizeStart(e, item, "end")}
                          className={`absolute right-0 top-0 bottom-0 w-2.5 cursor-ew-resize rounded-r-xs opacity-0 group-hover/bar:opacity-100 transition-opacity z-20 ${
                            isDark ? "hover:bg-white/40" : "hover:bg-black/20"
                          }`}
                          title="드래그하여 종료일 조절 (늘리기/줄이기)"
                        />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {/* 하단 '+ 항목 추가' 행 */}
            <div className="flex items-center h-11 bg-surface-container-low/20">
              <div className="w-56 sm:w-64 px-4 h-full flex items-center border-r border-outline-variant bg-surface-container-lowest shrink-0">
                <button
                  type="button"
                  onClick={onOpenCreateItem}
                  className="flex items-center gap-1.5 text-sm text-primary font-bold hover:underline cursor-pointer"
                >
                  <Plus size={15} />
                  <span>항목 추가</span>
                </button>
              </div>
              <div className="flex-1" />
            </div>
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}
