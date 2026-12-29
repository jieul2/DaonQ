"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { ProjectRoadmap, RoadmapItem } from "@/lib/roadmapTypes";
import { toast } from "@/lib/toast";
import { TimelineDay } from "./types";
import { parseLocalDate } from "./timelineUtils";

interface UseGanttDragAndResizeOptions {
  roadmap: ProjectRoadmap | null;
  timelineDays: TimelineDay[];
  dayWidth: number;
  readOnly?: boolean;
  persistRoadmap: (updated: ProjectRoadmap) => Promise<void>;
}

export function useGanttDragAndResize({
  roadmap,
  timelineDays,
  dayWidth,
  readOnly = false,
  persistRoadmap,
}: UseGanttDragAndResizeOptions) {
  const timelineScrollRef = useRef<HTMLDivElement>(null);

  const [resizingItemId, setResizingItemId] = useState<string | null>(null);
  const [resizePreviewStartDate, setResizePreviewStartDate] = useState<string | null>(null);
  const [resizePreviewEndDate, setResizePreviewEndDate] = useState<string | null>(null);

  const isResizingRef = useRef(false);
  const resizingItemRef = useRef<RoadmapItem | null>(null);
  const resizingEdgeRef = useRef<"start" | "end" | null>(null);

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

  const getLeftColWidth = useCallback(() => {
    const col = timelineScrollRef.current?.querySelector("[data-roadmap-left-col]");
    return col ? col.getBoundingClientRect().width : 224;
  }, []);

  const resolveDayIndexFromPointer = useCallback(
    (clientX: number): number | null => {
      const container = timelineScrollRef.current;
      if (!container) return null;
      const rect = container.getBoundingClientRect();
      const leftColWidth = getLeftColWidth();
      const x = clientX - rect.left + container.scrollLeft - leftColWidth;
      return Math.floor(x / dayWidth);
    },
    [dayWidth, getLeftColWidth]
  );

  useEffect(() => {
    const handleGlobalMouseMove = (e: MouseEvent) => {
      if (isResizingRef.current && resizingItemRef.current) {
        const dayElem = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement)?.closest(
          "[data-roadmap-date]"
        );
        let targetDateStr: string | null = dayElem?.getAttribute("data-roadmap-date") || null;

        if (!targetDateStr) {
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

        const container = timelineScrollRef.current;
        if (container) {
          const rect = container.getBoundingClientRect();
          const leftColWidth = getLeftColWidth();
          if (e.clientX < rect.left + leftColWidth + 32) {
            container.scrollLeft -= 14;
          } else if (e.clientX > rect.right - 32) {
            container.scrollLeft += 14;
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
        const target = resizingItemRef.current;
        const newStart = resizePreviewStartDate || target.startDate;
        const newEnd = resizePreviewEndDate || target.endDate;

        if (roadmap && (newStart !== target.startDate || newEnd !== target.endDate)) {
          const updatedItems = roadmap.items.map((it) =>
            it.id === target.id ? { ...it, startDate: newStart, endDate: newEnd } : it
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

          if (roadmap && (newStart !== item.startDate || newEnd !== item.endDate)) {
            const updatedItems = roadmap.items.map((it) =>
              it.id === item.id ? { ...it, startDate: newStart, endDate: newEnd } : it
            );
            persistRoadmap({ ...roadmap, items: updatedItems });
            toast.success(`일정을 이동했습니다. (${newStart} ~ ${newEnd})`);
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
    getLeftColWidth,
    timelineDays,
  ]);

  const handleResizeStart = useCallback(
    (e: React.MouseEvent, item: RoadmapItem, edge: "start" | "end") => {
      if (readOnly) return;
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
    [readOnly]
  );

  const handleBarMouseDown = useCallback(
    (e: React.MouseEvent, item: RoadmapItem) => {
      if (readOnly || e.button !== 0) return;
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
        duration = Math.max(0, Math.round((eMs - sMs) / 86400000));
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
    [readOnly, resolveDayIndexFromPointer, timelineDays]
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
