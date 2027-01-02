"use client";

import React, { useMemo } from "react";
import { Plus } from "lucide-react";
import {
  CalendarEvent,
  CalendarViewMode,
  DayCellData,
  compareEventsAllDayFirst,
  formatDateKey,
  getEventColorStyles,
  getEventTimeDisplay,
  getLocalDateKey,
} from "./calendarTypes";
import { DayNumber } from "./core/DayNumber";
import { EventChip } from "./core/EventChip";
import { WEEKDAYS_SUN_START } from "./core/WeekdayRow";

interface CalendarAgendaViewsProps {
  viewMode: Exclude<CalendarViewMode, "month">;
  currentDate: Date;
  weekDays: DayCellData[];
  eventsByDate: Map<string, CalendarEvent[]>;
  filteredEvents: CalendarEvent[];
  todayKey: string;
  isDark: boolean;
  onSelectDayCell: (day: DayCellData, elem: HTMLElement) => void;
  onOpenCreateModal: (date?: Date) => void;
  onOpenEditModal: (event: CalendarEvent) => void;
  onContextMenuEvent: (e: React.MouseEvent, event: CalendarEvent) => void;
  onContextMenuDay: (e: React.MouseEvent, date: Date, dateKey: string) => void;
}

export function CalendarAgendaViews({
  viewMode,
  currentDate,
  weekDays,
  eventsByDate,
  filteredEvents,
  todayKey,
  isDark,
  onSelectDayCell,
  onOpenCreateModal,
  onOpenEditModal,
  onContextMenuEvent,
  onContextMenuDay,
}: CalendarAgendaViewsProps) {
  const groupedList = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    const sorted = [...filteredEvents].sort((a, b) =>
      getLocalDateKey(a.startDate).localeCompare(getLocalDateKey(b.startDate))
    );
    for (const evt of sorted) {
      const key = getLocalDateKey(evt.startDate);
      if (!key) continue;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(evt);
    }
    map.forEach((list) => list.sort(compareEventsAllDayFirst));
    return Array.from(map.entries());
  }, [filteredEvents]);

  if (viewMode === "week") {
    return (
      <div className="bg-surface-container-lowest border border-outline-variant/80 rounded-lg overflow-x-auto scrollbar-thin">
        <div className="min-w-[680px] md:min-w-0 grid grid-cols-7 divide-x divide-outline-variant/65">
          {weekDays.map((day) => {
            const dayEvents = eventsByDate.get(day.dateKey) || [];
            const isToday = day.dateKey === todayKey;

            return (
              <div
                key={day.dateKey}
                onClick={(e) => onSelectDayCell(day, e.currentTarget)}
                onContextMenu={(e) => onContextMenuDay(e, day.date, day.dateKey)}
                className={`min-h-[380px] flex flex-col cursor-pointer transition-colors group ${
                  isToday ? "bg-primary/[0.025]" : "hover:bg-surface-container-low/35"
                }`}
              >
                <div className="flex items-center justify-between px-2.5 py-2 border-b border-outline-variant/70">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-[11px] font-medium ${
                        day.dayOfWeek === 0
                          ? "text-rose-600/80 dark:text-rose-400/80"
                          : day.dayOfWeek === 6
                          ? "text-sky-600/80 dark:text-sky-400/80"
                          : "text-on-surface-variant"
                      }`}
                    >
                      {WEEKDAYS_SUN_START[day.dayOfWeek]}
                    </span>
                    <DayNumber
                      day={day.dayNumber}
                      dayOfWeek={day.dayOfWeek}
                      isToday={isToday}
                      size="sm"
                    />
                  </div>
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

                <div className="p-1.5 space-y-1 flex-1 overflow-y-auto">
                  {dayEvents.map((evt) => (
                    <EventChip
                      key={evt._id || `${day.dateKey}-${evt.title}`}
                      event={evt}
                      isDark={isDark}
                      compact
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenEditModal(evt);
                      }}
                      onContextMenu={(e) => {
                        e.stopPropagation();
                        onContextMenuEvent(e, evt);
                      }}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (viewMode === "day") {
    const activeKey = formatDateKey(currentDate);
    const dayEvents = eventsByDate.get(activeKey) || [];
    const dowSun = currentDate.getDay();
    const isToday = activeKey === todayKey;

    return (
      <div
        onContextMenu={(e) => onContextMenuDay(e, currentDate, activeKey)}
        className="bg-surface-container-lowest border border-outline-variant/80 rounded-lg overflow-hidden"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-outline-variant/70">
          <div className="flex items-center gap-2.5">
            <DayNumber
              day={currentDate.getDate()}
              dayOfWeek={dowSun}
              isToday={isToday}
              size="lg"
            />
            <div>
              <h3 className="text-sm font-semibold text-on-surface">
                {currentDate.getMonth() + 1}월 {currentDate.getDate()}일 ({WEEKDAYS_SUN_START[dowSun]})
              </h3>
              <span className="text-xs text-on-surface-variant tabular-nums">
                일정 {dayEvents.length}개
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenCreateModal(currentDate)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-xs font-medium text-on-surface cursor-pointer"
          >
            <Plus size={13} />
            <span>이 날에 추가</span>
          </button>
        </div>

        {dayEvents.length === 0 ? (
          <div className="py-16 text-center text-xs text-on-surface-variant">
            등록된 일정이 없습니다.
          </div>
        ) : (
          <ul className="divide-y divide-outline-variant/65">
            {dayEvents.map((evt) => {
              const styles = getEventColorStyles(evt.color, isDark);
              const { isAllDay, timeText } = getEventTimeDisplay(evt, true);
              const startKey = getLocalDateKey(evt.startDate);
              const endKey = getLocalDateKey(evt.endDate);

              return (
                <li
                  key={evt._id || evt.title}
                  onClick={() => onOpenEditModal(evt)}
                  onContextMenu={(e) => {
                    e.stopPropagation();
                    onContextMenuEvent(e, evt);
                  }}
                  className="px-4 py-3 flex items-center justify-between gap-4 hover:bg-surface-container-low/60 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-1 h-7 rounded-full shrink-0"
                      style={{ backgroundColor: styles.accentColor }}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-on-surface truncate">{evt.title}</p>
                      {evt.description && (
                        <p className="text-xs text-on-surface-variant truncate mt-0.5">
                          {evt.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="text-xs text-on-surface-variant tabular-nums shrink-0 text-right">
                    <div>{isAllDay ? "종일" : timeText}</div>
                    {startKey !== endKey && (
                      <div className="text-[11px] opacity-75">
                        {startKey.slice(5)} – {endKey.slice(5)}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    );
  }

  // 목록 보기 (날짜별 그룹 아젠다)
  return (
    <div className="bg-surface-container-lowest border border-outline-variant/80 rounded-lg overflow-hidden">
      {groupedList.length === 0 ? (
        <div className="py-16 text-center text-xs text-on-surface-variant">
          등록된 일정이 없습니다.
        </div>
      ) : (
        <div className="divide-y divide-outline-variant/70">
          {groupedList.map(([dateKey, items]) => {
            const [y, m, d] = dateKey.split("-").map(Number);
            const dt = new Date(y, m - 1, d);
            const dowSun = dt.getDay();
            const isToday = dateKey === todayKey;

            return (
              <div
                key={dateKey}
                className={`flex flex-col sm:flex-row gap-2 sm:gap-5 px-4 py-3 ${
                  isToday ? "bg-primary/[0.025]" : ""
                }`}
              >
                <div className="flex sm:flex-col sm:w-20 items-center sm:items-start gap-2 sm:gap-0.5 shrink-0 pt-0.5">
                  <div className="flex items-center gap-1.5">
                    <DayNumber day={d} dayOfWeek={dowSun} isToday={isToday} size="sm" />
                    <span className="text-xs font-medium text-on-surface-variant">
                      {m}월 · {WEEKDAYS_SUN_START[dowSun]}
                    </span>
                  </div>
                </div>

                <div className="flex-1 min-w-0 space-y-1.5">
                  {items.map((evt) => {
                    const startKey = getLocalDateKey(evt.startDate);
                    const endKey = getLocalDateKey(evt.endDate);
                    const isMulti = startKey !== endKey;
                    const styles = getEventColorStyles(evt.color, isDark);
                    const { isAllDay, timeText } = getEventTimeDisplay(evt, true);

                    return (
                      <div
                        key={evt._id || `${dateKey}-${evt.title}`}
                        onClick={() => onOpenEditModal(evt)}
                        onContextMenu={(e) => {
                          e.stopPropagation();
                          onContextMenuEvent(e, evt);
                        }}
                        className="flex items-center justify-between gap-3 py-1 px-2 -mx-2 rounded hover:bg-surface-container-low/70 cursor-pointer transition-colors"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: styles.accentColor }}
                          />
                          <span className="text-sm font-medium text-on-surface truncate">
                            {evt.title}
                          </span>
                        </div>
                        <span className="text-xs text-on-surface-variant tabular-nums shrink-0">
                          {isMulti
                            ? `${startKey.slice(5)} – ${endKey.slice(5)}`
                            : isAllDay
                            ? "종일"
                            : timeText}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
