"use client";

import React, { useEffect, useRef } from "react";
import { X, Plus, Flag, MapPin, Repeat } from "lucide-react";
import {
  CalendarEvent,
  compareEventsAllDayFirst,
  getEventColorStyles,
  getLocalDateKey,
  getEventTimeDisplay,
} from "./calendarTypes";
import { DayNumber } from "./core/DayNumber";
import { EventChip } from "./core/EventChip";
import { WEEKDAYS_SUN_START } from "./core/WeekdayRow";

interface CalendarDayModalProps {
  date: Date;
  events: CalendarEvent[];
  anchorRect?: DOMRect | null;
  isDark?: boolean;
  onClose: () => void;
  onSelectEvent: (event: CalendarEvent) => void;
  onAddNewEvent: (date: Date) => void;
}

export function CalendarDayModal({
  date,
  events,
  anchorRect,
  isDark = false,
  onClose,
  onSelectEvent,
  onAddNewEvent,
}: CalendarDayModalProps) {
  const popoverRef = useRef<HTMLDivElement>(null);
  const dowSun = date.getDay();

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  const multiDayEvents = events
    .filter((e) => getLocalDateKey(e.startDate) !== getLocalDateKey(e.endDate))
    .sort(compareEventsAllDayFirst);
  const singleDayEvents = events
    .filter((e) => getLocalDateKey(e.startDate) === getLocalDateKey(e.endDate))
    .sort(compareEventsAllDayFirst);

  let popoverStyle: React.CSSProperties = {};
  if (anchorRect && typeof window !== "undefined" && window.innerWidth >= 640) {
    const popoverWidth = 296;
    const padding = 12;

    let left = anchorRect.left + anchorRect.width / 2 - popoverWidth / 2;
    if (left < padding) left = padding;
    if (left + popoverWidth > window.innerWidth - padding) {
      left = window.innerWidth - popoverWidth - padding;
    }

    let top = anchorRect.top + 4;
    if (top + 360 > window.innerHeight - padding) {
      top = Math.max(padding, window.innerHeight - 380);
    }

    popoverStyle = {
      position: "fixed",
      top: `${top}px`,
      left: `${left}px`,
      width: `${popoverWidth}px`,
      zIndex: 60,
    };
  }

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/35 sm:bg-transparent flex items-center justify-center sm:block p-4"
    >
      <div
        ref={popoverRef}
        style={popoverStyle}
        className="w-[90vw] max-w-[300px] bg-surface-container-lowest border border-outline-variant rounded-lg p-3.5 shadow-md text-on-surface space-y-3 select-none"
      >
        <div className="flex items-center justify-between pb-2 border-b border-outline-variant/70">
          <div className="flex items-center gap-2">
            <DayNumber day={date.getDate()} dayOfWeek={dowSun} isSelected size="md" />
            <span className="text-sm font-semibold text-on-surface">
              {date.getMonth() + 1}월 {date.getDate()}일 ({WEEKDAYS_SUN_START[dowSun]})
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>

        <div className="space-y-1.5 max-h-[300px] overflow-y-auto pr-0.5 scrollbar-thin">
          {events.length === 0 ? (
            <p className="py-8 text-center text-xs text-on-surface-variant">
              등록된 일정이 없습니다.
            </p>
          ) : (
            <>
              {multiDayEvents.map((evt) => (
                <EventChip
                  key={evt._id || evt.title}
                  event={evt}
                  isDark={isDark}
                  showTime={false}
                  onClick={() => onSelectEvent(evt)}
                />
              ))}

              {singleDayEvents.map((evt) => {
                const styles = getEventColorStyles(evt.color, isDark);
                const { isAllDay, timeText } = getEventTimeDisplay(evt, true);

                return (
                  <button
                    type="button"
                    key={evt._id || evt.title}
                    onClick={() => onSelectEvent(evt)}
                    className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded hover:bg-surface-container-low cursor-pointer text-left transition-colors"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: styles.accentColor }}
                      />
                      <span className="min-w-0">
                        <span className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`text-xs font-medium truncate text-on-surface ${
                              evt.isCompleted ? "line-through opacity-50" : ""
                            }`}
                          >
                            {evt.title}
                          </span>
                          {evt.isDday && (
                            <Flag size={11} className="text-primary shrink-0" aria-label="D-Day 일정" />
                          )}
                          {evt.recurrence && evt.recurrence !== "none" && (
                            <Repeat size={10} className="text-on-surface-variant shrink-0" aria-label="반복 일정" />
                          )}
                        </span>
                        {evt.location && (
                          <span className="flex items-center gap-1 text-[11px] text-on-surface-variant truncate mt-0.5">
                            <MapPin size={10} className="shrink-0" />
                            <span className="truncate">{evt.location}</span>
                          </span>
                        )}
                      </span>
                    </span>
                    <span className="text-[11px] text-on-surface-variant tabular-nums shrink-0">
                      {isAllDay ? "종일" : timeText}
                    </span>
                  </button>
                );
              })}
            </>
          )}
        </div>

        <div className="pt-2 border-t border-outline-variant/70">
          <button
            type="button"
            onClick={() => onAddNewEvent(date)}
            className="w-full py-1.5 rounded-md hover:bg-surface-container-low text-xs font-medium text-primary flex items-center justify-center gap-1 cursor-pointer transition-colors"
          >
            <Plus size={14} />
            <span>이 날짜에 일정 추가</span>
          </button>
        </div>
      </div>
    </div>
  );
}
