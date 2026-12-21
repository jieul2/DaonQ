"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { ProjectRoadmap, RoadmapItem } from "@/lib/roadmapTypes";
import { toast } from "@/lib/toast";
import { TimelineDay } from "./types";
import { parseLocalDate } from "./timelineUtils";

interface UseGanttDragAndResizeOptions {
  roadmap: ProjectRoadmap;
  timelineDays: TimelineDay[];
  dayWidth: number;
  persistRoadmap: (updated: ProjectRoadmap) => Promise<void>;
}

export function useGanttDragAndResize({
  roadmap,
  timelineDays,
  dayWidth,
  persistRoadmap,
}: UseGanttDragAndResizeOptions) {
  const timelineScrollRef = useRef<HTMLDivElement>(null);

  // 바 리사이즈 상태 (시작일/종료일 양방향)
  const [resizingItemId, setResizingItemId] = useState<string | null>(null);
  const [resizePreviewStartDate, setResizePreviewStartDate] = useState<string | null>(null);
  const [resizePreviewEndDate, setResizePreviewEndDate] = useState<string | null>(null);

  const isResizingRef = useRef(false);
  const resizingItemRef = useRef<RoadmapItem | null>(null);
  const resizingEdgeRef = useRef<"start" | "end" | null>(null);

  // 바 전체 드래그 이동 상태 (DND & 스켈레톤 프리뷰)
  const [draggingItemId, setDraggingItemId] = useState<string | null>(null);
  const [dragPreviewStartDate, setDragPreviewStartDate] = useState<string | null>(null);
  const [dragPreviewEndDate, setDragPreviewEndDate] = useState<string | null>(null);
  const [isDraggingActive, setIsDraggingActive] = useState(false);

  const isDraggingBarRef = useRef(false);
  const draggingItemRef = useRef<RoadmapItem | null>(null);
  const dragStartXRef = useRef(0);
  const dragStartYRef = useRef(0);
  const hasDraggedRef = useRef(false);
  const grabOffsetDaysRef = useRef(0);
  const dragDurationDaysRef = useRef(0);
  const justDraggedRef = useRef(false);

  const resolveDayIndexFromPointer = useCallback(
    (clientX: number): number | null => {
      if (!timelineScrollRef.current) return null;
      const rect = timelineScrollRef.current.getBoundingClientRect();
      const scrollLeft = timelineScrollRef.current.scrollLeft;
      const leftColElem = timelineScrollRef.current.querySelector(
        ".border-r.border-outline-variant"
      );
      const leftColWidth = leftColElem ? leftColElem.getBoundingClientRect().width : 224;
      const x = clientX - rect.left + scrollLeft - leftColWidth;
      return Math.floor(x / dayWidth);
    },
    [dayWidth]
  );

  useEffect(() => {
    const handleGlobalMouseMove = (e: MouseEvent) => {
      // 1. 바 리사이즈 처리
      if (isResizingRef.current && resizingItemRef.current) {
        const dayElem = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement)?.closest(
          "[data-roadmap-date]"
        );
        let targetDateStr: string | null = null;

        if (dayElem) {
          targetDateStr = dayElem.getAttribute("data-roadmap-date");
        } else {
          const dayIdx = resolveDayIndexFromPointer(e.clientX);
          if (dayIdx !== null && timelineDays[dayIdx]) {
            targetDateStr = timelineDays[dayIdx].dateStr;
          }
        }

        if (!targetDateStr) return;

        if (resizingEdgeRef.current === "end") {
          if (targetDateStr >= resizingItemRef.current.startDate) {
            setResizePreviewEndDate(targetDateStr);
          }
        } else if (resizingEdgeRef.current === "start") {
          if (targetDateStr <= resizingItemRef.current.endDate) {
            setResizePreviewStartDate(targetDateStr);
          }
        }
        return;
      }

      // 2. 바 전체 드래그 이동 처리
      if (isDraggingBarRef.current && draggingItemRef.current) {
        if (!hasDraggedRef.current) {
          const dist = Math.hypot(
            e.clientX - dragStartXRef.current,
            e.clientY - dragStartYRef.current
          );
          if (dist < 4) return;
          hasDraggedRef.current = true;
          setIsDraggingActive(true);
          window.getSelection()?.removeAllRanges();
        }

        // 좌우 경계 접근 시 자동 가로 스크롤
        if (timelineScrollRef.current) {
          const rect = timelineScrollRef.current.getBoundingClientRect();
          const leftColElem = timelineScrollRef.current.querySelector(
            ".border-r.border-outline-variant"
          );
          const leftColWidth = leftColElem ? leftColElem.getBoundingClientRect().width : 224;
          const timelineVisibleLeft = rect.left + leftColWidth;
          const timelineVisibleRight = rect.right;

          if (e.clientX < timelineVisibleLeft + 36) {
            timelineScrollRef.current.scrollLeft -= 14;
          } else if (e.clientX > timelineVisibleRight - 36) {
            timelineScrollRef.current.scrollLeft += 14;
          }
        }

        let targetDayIdx: number | null = null;
        const dayElem = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement)?.closest(
          "[data-roadmap-date]"
        );
        if (dayElem) {
          const dateStr = dayElem.getAttribute("data-roadmap-date");
          if (dateStr) {
            const idx = timelineDays.findIndex((d) => d.dateStr === dateStr);
            if (idx !== -1) targetDayIdx = idx;
          }
        }
        if (targetDayIdx === null) {
          targetDayIdx = resolveDayIndexFromPointer(e.clientX);
        }

        if (targetDayIdx !== null && timelineDays.length > 0) {
          const duration = dragDurationDaysRef.current;
          const grabOffset = grabOffsetDaysRef.current;
          const boundedTargetIdx = Math.max(0, Math.min(timelineDays.length - 1, targetDayIdx));
          const maxStartIdx = Math.max(0, timelineDays.length - 1 - duration);
          const newStartIdx = Math.max(0, Math.min(maxStartIdx, boundedTargetIdx - grabOffset));
          const newEndIdx = Math.min(timelineDays.length - 1, newStartIdx + duration);

          const startDay = timelineDays[newStartIdx];
          const endDay = timelineDays[newEndIdx];
          if (startDay && endDay) {
            setDragPreviewStartDate(startDay.dateStr);
            setDragPreviewEndDate(endDay.dateStr);
          }
        }
      }
    };

    const handleGlobalMouseUp = () => {
      if (isResizingRef.current && resizingItemRef.current) {
        const targetId = resizingItemRef.current.id;
        const newStart = resizePreviewStartDate || resizingItemRef.current.startDate;
        const newEnd = resizePreviewEndDate || resizingItemRef.current.endDate;

        if (
          newStart !== resizingItemRef.current.startDate ||
          newEnd !== resizingItemRef.current.endDate
        ) {
          const updatedItems = roadmap.items.map((it) =>
            it.id === targetId ? { ...it, startDate: newStart, endDate: newEnd } : it
          );
          persistRoadmap({ ...roadmap, items: updatedItems });
        }
        isResizingRef.current = false;
        resizingItemRef.current = null;
        resizingEdgeRef.current = null;
        setResizingItemId(null);
        setResizePreviewStartDate(null);
        setResizePreviewEndDate(null);
      }

      if (isDraggingBarRef.current && draggingItemRef.current) {
        const item = draggingItemRef.current;
        if (hasDraggedRef.current) {
          justDraggedRef.current = true;
          setTimeout(() => {
            justDraggedRef.current = false;
          }, 120);

          const newStart = dragPreviewStartDate || item.startDate;
          const newEnd = dragPreviewEndDate || item.endDate;

          if (newStart !== item.startDate || newEnd !== item.endDate) {
            const updatedItems = roadmap.items.map((it) =>
              it.id === item.id ? { ...it, startDate: newStart, endDate: newEnd } : it
            );
            persistRoadmap({ ...roadmap, items: updatedItems });
            toast.success(`'${item.title}' 일정이 이동되었습니다. (${newStart} ~ ${newEnd})`);
          }
        }

        isDraggingBarRef.current = false;
        draggingItemRef.current = null;
        hasDraggedRef.current = false;
        setIsDraggingActive(false);
        setDraggingItemId(null);
        setDragPreviewStartDate(null);
        setDragPreviewEndDate(null);
      }
    };

    window.addEventListener("mousemove", handleGlobalMouseMove);
    window.addEventListener("mouseup", handleGlobalMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleGlobalMouseMove);
      window.removeEventListener("mouseup", handleGlobalMouseUp);
    };
  }, [
    roadmap,
    resizePreviewStartDate,
    resizePreviewEndDate,
    dragPreviewStartDate,
    dragPreviewEndDate,
    persistRoadmap,
    resolveDayIndexFromPointer,
    timelineDays,
  ]);

  const handleResizeStart = useCallback(
    (e: React.MouseEvent, item: RoadmapItem, edge: "start" | "end") => {
      e.stopPropagation();
      e.preventDefault();
      window.getSelection()?.removeAllRanges();
      isResizingRef.current = true;
      resizingItemRef.current = item;
      resizingEdgeRef.current = edge;
      setResizingItemId(item.id);
      setResizePreviewStartDate(item.startDate);
      setResizePreviewEndDate(item.endDate);
    },
    []
  );

  const handleBarMouseDown = useCallback(
    (e: React.MouseEvent, item: RoadmapItem) => {
      if (e.button !== 0) return;
      window.getSelection()?.removeAllRanges();

      isDraggingBarRef.current = true;
      hasDraggedRef.current = false;
      draggingItemRef.current = item;
      dragStartXRef.current = e.clientX;
      dragStartYRef.current = e.clientY;

      const itemStartIdx = timelineDays.findIndex((d) => d.dateStr === item.startDate);
      const itemEndIdx = timelineDays.findIndex((d) => d.dateStr === item.endDate);

      let duration = 0;
      if (itemStartIdx !== -1 && itemEndIdx !== -1) {
        duration = Math.max(0, itemEndIdx - itemStartIdx);
      } else {
        const sMs = parseLocalDate(item.startDate).getTime();
        const eMs = parseLocalDate(item.endDate).getTime();
        duration = Math.max(0, Math.round((eMs - sMs) / (1000 * 60 * 60 * 24)));
      }
      dragDurationDaysRef.current = duration;

      let clickDayIdx = itemStartIdx !== -1 ? itemStartIdx : 0;
      const calculatedIdx = resolveDayIndexFromPointer(e.clientX);
      if (calculatedIdx !== null && calculatedIdx >= 0 && calculatedIdx < timelineDays.length) {
        clickDayIdx = calculatedIdx;
      }

      const startBaseIdx = itemStartIdx !== -1 ? itemStartIdx : clickDayIdx;
      grabOffsetDaysRef.current = Math.max(0, Math.min(duration, clickDayIdx - startBaseIdx));

      setDraggingItemId(item.id);
      setDragPreviewStartDate(item.startDate);
      setDragPreviewEndDate(item.endDate);
    },
    [resolveDayIndexFromPointer, timelineDays]
  );

  const shouldSuppressClick = useCallback(() => {
    return justDraggedRef.current || hasDraggedRef.current;
  }, []);

  return {
    timelineScrollRef,
    resizingItemId,
    resizePreviewStartDate,
    resizePreviewEndDate,
    draggingItemId,
    dragPreviewStartDate,
    dragPreviewEndDate,
    isDraggingActive,
    handleResizeStart,
    handleBarMouseDown,
    shouldSuppressClick,
  };
}
