"use client";

import React from "react";
import {
  CalendarEvent,
  getDaysDiff,
  getLocalDateKey,
} from "../calendarTypes";

interface CalendarResizeTooltipProps {
  resizingEvent: CalendarEvent | null;
  resizingEdge: "start" | "end";
  resizePreviewStartDate: string | null;
  resizePreviewEndDate: string | null;
}

export function CalendarResizeTooltip({
  resizingEvent,
  resizingEdge,
  resizePreviewStartDate,
  resizePreviewEndDate,
}: CalendarResizeTooltipProps) {
  if (!resizingEvent || (!resizePreviewStartDate && !resizePreviewEndDate)) {
    return null;
  }

  const startKey =
    resizePreviewStartDate || getLocalDateKey(resizingEvent.startDate);
  const endKey =
    resizePreviewEndDate || getLocalDateKey(resizingEvent.endDate);
  const durationDays = Math.max(1, getDaysDiff(startKey, endKey) + 1);

  return (
    <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-3.5 py-1.5 bg-primary text-on-primary rounded-lg shadow-md text-xs font-semibold flex items-center gap-2 pointer-events-none transition-all duration-150">
      <span className="w-2 h-2 rounded-full bg-on-primary shrink-0" />
      <span>{resizingEvent.title}</span>
      <span className="opacity-60">|</span>
      <span className="font-mono">
        {startKey} ~ {endKey}
      </span>
      <span className="text-[10px] bg-black/25 px-2 py-0.5 rounded-full font-semibold">
        {resizingEdge === "start" ? "시작일 조절" : "종료일 조절"} (
        {durationDays}일간)
      </span>
    </div>
  );
}
