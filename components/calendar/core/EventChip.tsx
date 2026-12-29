"use client";

import React from "react";
import { CalendarEvent, getEventColorStyles, getEventTimeDisplay } from "../calendarTypes";

interface EventChipProps {
  event: CalendarEvent;
  isDark: boolean;
  showTime?: boolean;
  compact?: boolean;
  onClick?: (e: React.MouseEvent) => void;
  onContextMenu?: (e: React.MouseEvent) => void;
}

/**
 * 다온큐 전역 재사용 가능 플랫 일정 칩.
 * 그림자·외곽 테두리 대신 좌측 악센트 바(2.5px)와 은은한 틴트로만 구분합니다.
 */
export function EventChip({
  event,
  isDark,
  showTime = true,
  compact = false,
  onClick,
  onContextMenu,
}: EventChipProps) {
  const styles = getEventColorStyles(event.color, isDark);
  const { isAllDay, timeText } = getEventTimeDisplay(event, false);

  return (
    <div
      onClick={onClick}
      onContextMenu={onContextMenu}
      style={{
        backgroundColor: styles.bgRgba,
        borderLeftColor: styles.accentColor,
        color: styles.textColor,
      }}
      className={`flex items-center gap-1.5 border-l-[2.5px] rounded-r-[3px] min-w-0 cursor-pointer hover:brightness-95 dark:hover:brightness-110 transition-[filter] ${
        compact ? "px-1.5 py-0.5 text-[11px]" : "px-2 py-1 text-xs"
      } ${event.isCompleted ? "opacity-55 line-through" : ""}`}
      title={event.title}
    >
      {showTime && !isAllDay && (
        <span className="tabular-nums text-[11px] opacity-75 shrink-0 leading-none">
          {timeText}
        </span>
      )}
      <span className="truncate font-medium leading-tight">{event.title}</span>
    </div>
  );
}
