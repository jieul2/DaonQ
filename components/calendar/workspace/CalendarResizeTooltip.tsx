"use client";

import React from "react";
import { CalendarEvent, getDaysDiff, getLocalDateKey } from "../calendarTypes";

interface CalendarResizeTooltipProps {
  resizingEvent: CalendarEvent | null;
  resizingEdge: "start" | "end";
  resizePreviewStartDate: string | null;
  resizePreviewEndDate: string | null;
}

export function CalendarResizeTooltip({
  resizingEvent,
  resizePreviewStartDate,
  resizePreviewEndDate,
}: CalendarResizeTooltipProps) {
  if (!resizingEvent || (!resizePreviewStartDate && !resizePreviewEndDate)) {
    return null;
  }

  const startKey = resizePreviewStartDate || getLocalDateKey(resizingEvent.startDate);
  const endKey = resizePreviewEndDate || getLocalDateKey(resizingEvent.endDate);
  const durationDays = Math.max(1, getDaysDiff(startKey, endKey) + 1);

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-3 py-1.5 bg-surface-container-lowest border border-outline-variant rounded-md shadow-sm text-xs text-on-surface flex items-center gap-2.5 pointer-events-none tabular-nums">
      <span className="font-medium truncate max-w-[180px]">{resizingEvent.title}</span>
      <span className="text-on-surface-variant">
        {startKey.slice(5).replace("-", ".")} – {endKey.slice(5).replace("-", ".")}
      </span>
      <span className="text-primary font-medium">{durationDays}일</span>
    </div>
  );
}
