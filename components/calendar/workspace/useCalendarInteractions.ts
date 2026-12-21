"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import type React from "react";
import {
  CalendarEvent,
  formatDateKey,
  getLocalDateKey,
  parseDateOnly,
  getDaysDiff,
} from "../calendarTypes";
import { buildUpdatedDateRangeIso, computeDragPreview } from "./calendarLayout";
import type { DragPreviewState } from "./types";

interface UseCalendarInteractionsParams {
  setEvents: React.Dispatch<React.SetStateAction<CalendarEvent[]>>;
  onSaveEvent: (eventData: Partial<CalendarEvent>) => Promise<void>;
}

export function useCalendarInteractions({
  setEvents,
  onSaveEvent,
}: UseCalendarInteractionsParams) {
  // 1. DND 날짜 이동 상태 및 스켈레톤 프리뷰
  const [draggingEvent, setDraggingEvent] = useState<CalendarEvent | null>(null);
  const [dragOverDate, setDragOverDate] = useState<string | null>(null);
  const [dragGrabDateKey, setDragGrabDateKey] = useState<string | null>(null);
  const dragPreviewRef = useRef<DragPreviewState | null>(null);

  const dragPreview = useMemo(
    () => computeDragPreview(draggingEvent, dragOverDate, dragGrabDateKey),
    [draggingEvent, dragOverDate, dragGrabDateKey]
  );

  useEffect(() => {
    dragPreviewRef.current = dragPreview;
  }, [dragPreview]);

  // 2. 마우스 리사이즈(기간 조절) 상태
  const [resizingEvent, setResizingEvent] = useState<CalendarEvent | null>(null);
  const [resizingEdge, setResizingEdge] = useState<"start" | "end">("end");
  const [resizePreviewStartDate, setResizePreviewStartDate] = useState<
    string | null
  >(null);
  const [resizePreviewEndDate, setResizePreviewEndDate] = useState<
    string | null
  >(null);

  const isResizingRef = useRef(false);
  const resizingEdgeRef = useRef<"start" | "end">("end");
  const resizePreviewStartDateRef = useRef<string | null>(null);
  const resizePreviewEndDateRef = useRef<string | null>(null);

  // 3. 마우스 리사이즈 전역 이벤트 (시작일/종료일 양방향 지원)
  useEffect(() => {
    const handleGlobalMouseMove = (e: MouseEvent) => {
      if (!isResizingRef.current || !resizingEvent) return;

      const elements = document.elementsFromPoint(e.clientX, e.clientY);
      let targetDateKey: string | null = null;
      for (const el of elements) {
        const cell = el.closest("[data-date-key]");
        if (cell) {
          targetDateKey = cell.getAttribute("data-date-key");
          if (targetDateKey) break;
        }
      }

      if (targetDateKey) {
        if (resizingEdgeRef.current === "start") {
          const currentEnd =
            resizePreviewEndDateRef.current ||
            getLocalDateKey(resizingEvent.endDate);
          if (
            targetDateKey <= currentEnd &&
            targetDateKey !== resizePreviewStartDateRef.current
          ) {
            resizePreviewStartDateRef.current = targetDateKey;
            setResizePreviewStartDate(targetDateKey);
          }
        } else {
          const currentStart =
            resizePreviewStartDateRef.current ||
            getLocalDateKey(resizingEvent.startDate);
          if (
            targetDateKey >= currentStart &&
            targetDateKey !== resizePreviewEndDateRef.current
          ) {
            resizePreviewEndDateRef.current = targetDateKey;
            setResizePreviewEndDate(targetDateKey);
          }
        }
      }
    };

    const handleGlobalMouseUp = async () => {
      if (!isResizingRef.current || !resizingEvent) return;
      isResizingRef.current = false;

      const origStartKey = getLocalDateKey(resizingEvent.startDate);
      const origEndKey = getLocalDateKey(resizingEvent.endDate);
      const newStartKey = resizePreviewStartDateRef.current || origStartKey;
      const newEndKey = resizePreviewEndDateRef.current || origEndKey;
      const hasChanged =
        newStartKey !== origStartKey || newEndKey !== origEndKey;

      if (hasChanged && newStartKey <= newEndKey) {
        const { startDate: updatedStartDate, endDate: updatedEndDate } =
          buildUpdatedDateRangeIso(resizingEvent, newStartKey, newEndKey);

        setEvents((prev) =>
          prev.map((evt) =>
            evt._id === resizingEvent._id
              ? { ...evt, startDate: updatedStartDate, endDate: updatedEndDate }
              : evt
          )
        );

        await onSaveEvent({
          _id: resizingEvent._id,
          startDate: updatedStartDate,
          endDate: updatedEndDate,
        });
      }

      setResizingEvent(null);
      setResizePreviewStartDate(null);
      setResizePreviewEndDate(null);
      resizePreviewStartDateRef.current = null;
      resizePreviewEndDateRef.current = null;
    };

    window.addEventListener("mousemove", handleGlobalMouseMove);
    window.addEventListener("mouseup", handleGlobalMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleGlobalMouseMove);
      window.removeEventListener("mouseup", handleGlobalMouseUp);
    };
  }, [resizingEvent, setEvents, onSaveEvent]);

  const handleResizeStart = (
    e: React.MouseEvent,
    event: CalendarEvent,
    edge: "start" | "end" = "end"
  ) => {
    e.stopPropagation();
    e.preventDefault();
    if (typeof window !== "undefined") {
      window.getSelection()?.removeAllRanges();
    }
    isResizingRef.current = true;
    resizingEdgeRef.current = edge;
    const sKey = getLocalDateKey(event.startDate);
    const eKey = getLocalDateKey(event.endDate);
    resizePreviewStartDateRef.current = sKey;
    resizePreviewEndDateRef.current = eKey;
    setResizingEdge(edge);
    setResizingEvent(event);
    setResizePreviewStartDate(sKey);
    setResizePreviewEndDate(eKey);
  };

  // 4. DND 이동 핸들러
  const handleDragStart = (
    e: React.DragEvent,
    event: CalendarEvent,
    grabDateKey?: string
  ) => {
    if (typeof window !== "undefined") {
      window.getSelection()?.removeAllRanges();
    }
    e.dataTransfer.setData("text/plain", event._id || "");
    e.dataTransfer.effectAllowed = "move";
    setDraggingEvent(event);
    setDragGrabDateKey(grabDateKey || getLocalDateKey(event.startDate));
  };

  const handleDragEnd = () => {
    setDraggingEvent(null);
    setDragOverDate(null);
    setDragGrabDateKey(null);
  };

  const handleCellDragOver = (e: React.DragEvent, dateKey: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverDate !== dateKey) {
      setDragOverDate(dateKey);
    }
  };

  const handleCellDrop = async (
    e: React.DragEvent,
    targetDateKey?: string
  ) => {
    e.preventDefault();
    const eventToMove = draggingEvent;
    const currentPreview = dragPreviewRef.current || dragPreview;

    setDragOverDate(null);
    setDraggingEvent(null);
    setDragGrabDateKey(null);
    dragPreviewRef.current = null;

    if (!eventToMove || !eventToMove._id) return;

    const origStartKey = getLocalDateKey(eventToMove.startDate);
    const origEndKey = getLocalDateKey(eventToMove.endDate);
    const durationDays = Math.max(1, getDaysDiff(origStartKey, origEndKey) + 1);

    let newStartKey: string;
    let newEndKey: string;

    if (currentPreview) {
      newStartKey = currentPreview.startKey;
      newEndKey = currentPreview.endKey;
    } else if (targetDateKey) {
      const grabKey = dragGrabDateKey || origStartKey;
      const dayDiff = getDaysDiff(grabKey, targetDateKey);
      const sDate = parseDateOnly(origStartKey);
      sDate.setDate(sDate.getDate() + dayDiff);
      newStartKey = formatDateKey(sDate);

      const eDate = parseDateOnly(newStartKey);
      eDate.setDate(eDate.getDate() + durationDays - 1);
      newEndKey = formatDateKey(eDate);
    } else {
      return;
    }

    if (newStartKey === origStartKey && newEndKey === origEndKey) return;

    const { startDate: updatedStartDate, endDate: updatedEndDate } =
      buildUpdatedDateRangeIso(eventToMove, newStartKey, newEndKey);

    setEvents((prev) =>
      prev.map((evt) =>
        evt._id === eventToMove._id
          ? { ...evt, startDate: updatedStartDate, endDate: updatedEndDate }
          : evt
      )
    );

    await onSaveEvent({
      _id: eventToMove._id,
      startDate: updatedStartDate,
      endDate: updatedEndDate,
    });
  };

  return {
    draggingEvent,
    dragOverDate,
    dragPreview,
    resizingEvent,
    resizingEdge,
    resizePreviewStartDate,
    resizePreviewEndDate,
    handleResizeStart,
    handleDragStart,
    handleDragEnd,
    handleCellDragOver,
    handleCellDrop,
  };
}
