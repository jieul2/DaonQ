"use client";

import React, { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Calendar, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useMounted } from "@/lib/hooks/useMounted";
import {
  CalendarEvent,
  compareEventsAllDayFirst,
  getLocalDateKey,
  getEventTimeDisplay,
} from "@/components/calendar/calendarTypes";

interface SelectedDayState {
  dateKey: string;
  dayNum: number;
  dateTitle: string;
  events: CalendarEvent[];
  x: number;
  y: number;
  placeBelow: boolean;
}

export function MiniCalendarWidget({ events = [] }: { events?: CalendarEvent[] }) {
  const mounted = useMounted();
  const [current, setCurrent] = useState(() => new Date());
  const year = current.getFullYear();
  const month = current.getMonth();

  const today = new Date();
  const todayYear = today.getFullYear();
  const todayMonth = today.getMonth();
  const todayDate = today.getDate();

  const prevMonth = () => setCurrent(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrent(new Date(year, month + 1, 1));
  const resetToToday = () => setCurrent(new Date());

  const firstDay = new Date(year, month, 1).getDay();
  const lastDate = new Date(year, month + 1, 0).getDate();
  const prevMonthLastDate = new Date(year, month, 0).getDate();

  const dayEventsMap = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    events.forEach((evt) => {
      try {
        const s = getLocalDateKey(evt.startDate);
        const e = getLocalDateKey(evt.endDate);
        if (!s || !e) return;
        const [sY, sM, sD] = s.split("-").map(Number);
        const [eY, eM, eD] = e.split("-").map(Number);
        const cur = new Date(sY, sM - 1, sD);
        const end = new Date(eY, eM - 1, eD);
        let loop = 0;
        while (cur <= end && loop < 366) {
          loop++;
          const k = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, "0")}-${String(cur.getDate()).padStart(2, "0")}`;
          if (!map.has(k)) map.set(k, []);
          map.get(k)!.push(evt);
          cur.setDate(cur.getDate() + 1);
        }
      } catch {}
    });
    map.forEach((list) => list.sort(compareEventsAllDayFirst));
    return map;
  }, [events]);

  const [selectedDay, setSelectedDay] = useState<SelectedDayState | null>(null);

  useEffect(() => {
    if (!selectedDay) return;
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("[data-calendar-popover]")) return;
      setSelectedDay(null);
    };
    const handleScrollOrResize = (e: Event) => {
      // 팝오버 내부 목록 스크롤은 유지하고, 외부 페이지/컨테이너 스크롤 시 닫기
      if (e.type === "scroll") {
        const target = e.target as HTMLElement | null;
        if (target && target instanceof Element && target.closest("[data-calendar-popover]")) {
          return;
        }
      }
      setSelectedDay(null);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedDay(null);
    };
    window.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("scroll", handleScrollOrResize, { capture: true, passive: true });
    window.addEventListener("resize", handleScrollOrResize);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("scroll", handleScrollOrResize, { capture: true });
      window.removeEventListener("resize", handleScrollOrResize);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedDay]);

  const handleClickDate = (
    e: React.MouseEvent<HTMLElement>,
    dateKey: string,
    dayNum: number,
    fullDate: Date,
    evts: CalendarEvent[]
  ) => {
    e.stopPropagation();
    if (selectedDay?.dateKey === dateKey) {
      setSelectedDay(null);
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const placeBelow = rect.top < 230;
    const dayNames = ["일", "월", "화", "수", "목", "금", "토"];
    const dateTitle = `${fullDate.getMonth() + 1}월 ${fullDate.getDate()}일 (${dayNames[fullDate.getDay()]})`;

    const popoverWidth = 280;
    const padding = 12;
    let targetX = rect.left + rect.width / 2;
    if (typeof window !== "undefined") {
      if (targetX - popoverWidth / 2 < padding) targetX = padding + popoverWidth / 2;
      else if (targetX + popoverWidth / 2 > window.innerWidth - padding) {
        targetX = window.innerWidth - padding - popoverWidth / 2;
      }
    }

    setSelectedDay({
      dateKey,
      dayNum,
      dateTitle,
      events: evts,
      x: Math.round(targetX),
      y: placeBelow ? Math.round(rect.bottom + 8) : Math.round(rect.top - 8),
      placeBelow,
    });
  };

  const gridCells = useMemo(() => {
    const cells: Array<{
      dayNum: number;
      isCurrentMonth: boolean;
      dateKey: string;
      fullDate: Date;
      isSunday: boolean;
      isSaturday: boolean;
      isToday: boolean;
    }> = [];

    for (let i = firstDay - 1; i >= 0; i--) {
      const d = prevMonthLastDate - i;
      const obj = new Date(year, month - 1, d);
      cells.push({
        dayNum: d,
        isCurrentMonth: false,
        dateKey: `${obj.getFullYear()}-${String(obj.getMonth() + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
        fullDate: obj,
        isSunday: obj.getDay() === 0,
        isSaturday: obj.getDay() === 6,
        isToday: obj.getFullYear() === todayYear && obj.getMonth() === todayMonth && d === todayDate,
      });
    }

    for (let d = 1; d <= lastDate; d++) {
      const obj = new Date(year, month, d);
      cells.push({
        dayNum: d,
        isCurrentMonth: true,
        dateKey: `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
        fullDate: obj,
        isSunday: obj.getDay() === 0,
        isSaturday: obj.getDay() === 6,
        isToday: year === todayYear && month === todayMonth && d === todayDate,
      });
    }

    const totalSlots = cells.length <= 35 ? 35 : 42;
    for (let d = 1; d <= totalSlots - cells.length; d++) {
      const obj = new Date(year, month + 1, d);
      cells.push({
        dayNum: d,
        isCurrentMonth: false,
        dateKey: `${obj.getFullYear()}-${String(obj.getMonth() + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
        fullDate: obj,
        isSunday: obj.getDay() === 0,
        isSaturday: obj.getDay() === 6,
        isToday: obj.getFullYear() === todayYear && obj.getMonth() === todayMonth && d === todayDate,
      });
    }

    return cells;
  }, [year, month, firstDay, lastDate, prevMonthLastDate, todayYear, todayMonth, todayDate]);

  return (
    <div className="flex flex-col h-full select-none">
      <div className="flex items-center justify-between pb-1 mb-0.5 shrink-0">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-bold text-on-surface tabular-nums">
            {year}년 {month + 1}월
          </span>
          <button
            type="button"
            onClick={resetToToday}
            className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-surface-container-low hover:bg-surface-container text-on-surface-variant transition-colors cursor-pointer"
          >
            오늘
          </button>
        </div>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={prevMonth}
            className="w-6 h-6 flex items-center justify-center rounded hover:bg-surface-container-low text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
            aria-label="이전 달"
          >
            <ChevronLeft size={14} />
          </button>
          <button
            type="button"
            onClick={nextMonth}
            className="w-6 h-6 flex items-center justify-center rounded hover:bg-surface-container-low text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
            aria-label="다음 달"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 text-center text-[11px] font-medium py-0.5 shrink-0">
        <span className="text-rose-500">일</span>
        <span className="text-on-surface-variant">월</span>
        <span className="text-on-surface-variant">화</span>
        <span className="text-on-surface-variant">수</span>
        <span className="text-on-surface-variant">목</span>
        <span className="text-on-surface-variant">금</span>
        <span className="text-primary">토</span>
      </div>

      <div
        className={`grid grid-cols-7 text-center flex-1 min-h-0 ${
          gridCells.length > 35 ? "grid-rows-6" : "grid-rows-5"
        }`}
      >
        {gridCells.map((cell) => {
          const dayEvts = dayEventsMap.get(cell.dateKey) || [];
          const hasEvents = dayEvts.length > 0;
          const isSelected = selectedDay?.dateKey === cell.dateKey;

          return (
            <button
              type="button"
              key={cell.dateKey}
              onClick={(e) =>
                handleClickDate(e, cell.dateKey, cell.dayNum, cell.fullDate, dayEvts)
              }
              className="relative flex flex-col items-center justify-center leading-none cursor-pointer group min-h-0"
            >
              <span
                className={`w-[22px] h-[22px] flex items-center justify-center rounded-md text-[11px] tabular-nums transition-colors ${
                  cell.isToday
                    ? "bg-primary text-on-primary font-semibold"
                    : isSelected
                    ? "bg-primary-container text-on-primary-container font-semibold"
                    : cell.isCurrentMonth
                    ? cell.isSunday
                      ? "text-rose-600 dark:text-rose-400 font-medium group-hover:bg-surface-container-low"
                      : cell.isSaturday
                      ? "text-primary font-medium group-hover:bg-surface-container-low"
                      : "text-on-surface font-medium group-hover:bg-surface-container-low"
                    : "text-on-surface-variant/35 group-hover:bg-surface-container-low/50"
                }`}
              >
                {cell.dayNum}
              </span>

              <span className="flex items-center justify-center gap-0.5 mt-[2px] h-[5px] shrink-0">
                {hasEvents &&
                  dayEvts.slice(0, 3).map((evt, idx) => (
                    <span
                      key={evt._id || idx}
                      style={{ backgroundColor: evt.color || "var(--primary)" }}
                      className="w-[4px] h-[4px] rounded-full shrink-0"
                    />
                  ))}
              </span>
            </button>
          );
        })}
      </div>

      {mounted &&
        selectedDay &&
        createPortal(
          <div
            data-calendar-popover
            onClick={(e) => e.stopPropagation()}
            style={{ top: `${selectedDay.y}px`, left: `${selectedDay.x}px` }}
            className={`fixed z-[999999] -translate-x-1/2 w-72 p-3.5 bg-surface-container-lowest border border-outline-variant rounded-xl shadow-md text-on-surface ${
              selectedDay.placeBelow ? "" : "-translate-y-full"
            }`}
          >
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-outline-variant">
              <span className="text-xs font-semibold text-on-surface flex items-center gap-1.5">
                <Calendar size={13} className="text-primary" />
                {selectedDay.dateTitle}
              </span>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-on-surface-variant tabular-nums">
                  {selectedDay.events.length}건
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedDay(null)}
                  className="p-0.5 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer"
                  aria-label="닫기"
                >
                  <X size={13} />
                </button>
              </div>
            </div>

            {selectedDay.events.length === 0 ? (
              <div className="py-4 text-center text-xs text-on-surface-variant space-y-1.5">
                <p>등록된 일정이 없습니다.</p>
                <Link
                  href="/calendar"
                  onClick={() => setSelectedDay(null)}
                  className="inline-block text-[11px] font-semibold text-primary hover:underline"
                >
                  캘린더에서 추가
                </Link>
              </div>
            ) : (
              <div className="space-y-1 max-h-56 overflow-y-auto pr-0.5">
                {selectedDay.events.slice(0, 5).map((evt, idx) => {
                  const { isAllDay, timeText } = getEventTimeDisplay(evt, true);
                  return (
                    <div
                      key={evt._id || idx}
                      className="flex items-center justify-between gap-2 py-1.5 px-1.5 rounded-md hover:bg-surface-container-low transition-colors"
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span
                          style={{ backgroundColor: evt.color || "var(--primary)" }}
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                        />
                        <span className="text-xs font-medium text-on-surface truncate">
                          {evt.title}
                        </span>
                      </div>
                      <span className="text-[11px] tabular-nums text-on-surface-variant shrink-0">
                        {isAllDay ? "종일" : timeText}
                      </span>
                    </div>
                  );
                })}
                {selectedDay.events.length > 5 && (
                  <Link
                    href="/calendar"
                    onClick={() => setSelectedDay(null)}
                    className="block pt-1.5 text-center text-[11px] font-semibold text-primary hover:underline"
                  >
                    외 {selectedDay.events.length - 5}건 더 보기
                  </Link>
                )}
              </div>
            )}
          </div>,
          document.body
        )}
    </div>
  );
}
