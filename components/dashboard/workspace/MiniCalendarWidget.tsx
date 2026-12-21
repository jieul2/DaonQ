"use client";

import React, { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Calendar, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useMounted } from "@/lib/hooks/useMounted";
import {
  CalendarEvent,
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

// 고대비 미니 캘린더 위젯 (클릭 시 일정 프리뷰 팝오버 연동)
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
          const y = cur.getFullYear();
          const m = String(cur.getMonth() + 1).padStart(2, "0");
          const d = String(cur.getDate()).padStart(2, "0");
          const k = `${y}-${m}-${d}`;
          if (!map.has(k)) map.set(k, []);
          map.get(k)!.push(evt);
          cur.setDate(cur.getDate() + 1);
        }
      } catch {}
    });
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
    window.addEventListener("mousedown", handleOutsideClick);
    return () => window.removeEventListener("mousedown", handleOutsideClick);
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
    const dayOfWeek = dayNames[fullDate.getDay()];
    const dateTitle = `${fullDate.getMonth() + 1}월 ${fullDate.getDate()}일 (${dayOfWeek}요일)`;

    const popoverWidth = 280;
    const padding = 12;
    let targetX = rect.left + rect.width / 2;
    if (typeof window !== "undefined") {
      if (targetX - popoverWidth / 2 < padding) {
        targetX = padding + popoverWidth / 2;
      } else if (targetX + popoverWidth / 2 > window.innerWidth - padding) {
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
      const prevDateObj = new Date(year, month - 1, d);
      const k = `${prevDateObj.getFullYear()}-${String(prevDateObj.getMonth() + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({
        dayNum: d,
        isCurrentMonth: false,
        dateKey: k,
        fullDate: prevDateObj,
        isSunday: prevDateObj.getDay() === 0,
        isSaturday: prevDateObj.getDay() === 6,
        isToday:
          prevDateObj.getFullYear() === todayYear &&
          prevDateObj.getMonth() === todayMonth &&
          d === todayDate,
      });
    }

    for (let d = 1; d <= lastDate; d++) {
      const currDateObj = new Date(year, month, d);
      const k = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({
        dayNum: d,
        isCurrentMonth: true,
        dateKey: k,
        fullDate: currDateObj,
        isSunday: currDateObj.getDay() === 0,
        isSaturday: currDateObj.getDay() === 6,
        isToday: year === todayYear && month === todayMonth && d === todayDate,
      });
    }

    const totalSlots = cells.length <= 35 ? 35 : 42;
    const nextSlots = totalSlots - cells.length;
    for (let d = 1; d <= nextSlots; d++) {
      const nextDateObj = new Date(year, month + 1, d);
      const k = `${nextDateObj.getFullYear()}-${String(nextDateObj.getMonth() + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({
        dayNum: d,
        isCurrentMonth: false,
        dateKey: k,
        fullDate: nextDateObj,
        isSunday: nextDateObj.getDay() === 0,
        isSaturday: nextDateObj.getDay() === 6,
        isToday:
          nextDateObj.getFullYear() === todayYear &&
          nextDateObj.getMonth() === todayMonth &&
          d === todayDate,
      });
    }

    return cells;
  }, [year, month, firstDay, lastDate, prevMonthLastDate, todayYear, todayMonth, todayDate]);

  return (
    <div className="flex flex-col justify-between h-full select-none">
      {/* 상단 컨트롤 바 */}
      <div className="flex items-center justify-between pb-2 mb-1 border-b border-outline-variant/60">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-on-surface tracking-tight">
            {year}년 {month + 1}월
          </span>
          <button
            type="button"
            onClick={resetToToday}
            className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-surface-container hover:bg-primary hover:text-on-primary text-on-surface-variant transition-colors cursor-pointer"
            title="오늘 날짜로 이동"
          >
            오늘
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={prevMonth}
            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-surface-container text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
            title="이전 달"
          >
            <ChevronLeft size={15} />
          </button>
          <button
            type="button"
            onClick={nextMonth}
            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-surface-container text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
            title="다음 달"
          >
            <ChevronRight size={15} />
          </button>
          <Link
            href="/calendar"
            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-surface-container text-primary transition-colors ml-0.5"
            title="전체 캘린더 열기"
          >
            <Calendar size={14} />
          </Link>
        </div>
      </div>

      {/* 요일 헤더 */}
      <div className="grid grid-cols-7 text-center text-[11px] font-bold py-1 border-b border-outline-variant/40 mb-1">
        <span className="text-rose-500">일</span>
        <span className="text-on-surface-variant">월</span>
        <span className="text-on-surface-variant">화</span>
        <span className="text-on-surface-variant">수</span>
        <span className="text-on-surface-variant">목</span>
        <span className="text-on-surface-variant">금</span>
        <span className="text-blue-500">토</span>
      </div>

      {/* 날짜 그리드 */}
      <div className="grid grid-cols-7 gap-y-1 gap-x-0.5 text-center flex-1 items-center">
        {gridCells.map((cell) => {
          const dayEvts = dayEventsMap.get(cell.dateKey) || [];
          const hasEvents = dayEvts.length > 0;
          const isSelected = selectedDay?.dateKey === cell.dateKey;

          return (
            <div
              key={cell.dateKey}
              onClick={(e) =>
                handleClickDate(e, cell.dateKey, cell.dayNum, cell.fullDate, dayEvts)
              }
              className="relative flex flex-col items-center justify-center py-0.5 group cursor-pointer"
            >
              <div
                className={`w-6.5 h-6.5 sm:w-7 sm:h-7 flex items-center justify-center rounded-xl text-xs transition-all ${
                  cell.isToday
                    ? "bg-primary text-on-primary font-bold shadow-xs ring-2 ring-primary/35 scale-105"
                    : isSelected
                    ? "bg-primary/20 text-primary font-bold ring-2 ring-primary scale-105 shadow-xs"
                    : cell.isCurrentMonth
                    ? cell.isSunday
                      ? "text-rose-600 dark:text-rose-400 font-bold group-hover:bg-surface-container"
                      : cell.isSaturday
                      ? "text-blue-600 dark:text-blue-400 font-bold group-hover:bg-surface-container"
                      : "text-on-surface font-semibold group-hover:bg-surface-container"
                    : "text-on-surface-variant/35 font-normal group-hover:bg-surface-container/50"
                } ${hasEvents && !cell.isToday && !isSelected ? "ring-1 ring-outline-variant/80" : ""}`}
              >
                {cell.dayNum}
              </div>

              <div className="flex items-center justify-center gap-0.5 mt-0.5 h-1">
                {hasEvents ? (
                  <>
                    {dayEvts.slice(0, 3).map((evt, idx) => (
                      <span
                        key={evt._id || idx}
                        style={{ backgroundColor: evt.color || "var(--primary)" }}
                        className="w-1.5 h-1.5 rounded-full shadow-xs shrink-0 ring-1 ring-background"
                      />
                    ))}
                    {dayEvts.length > 3 && (
                      <span className="w-1 h-1 rounded-full bg-on-surface-variant shrink-0" />
                    )}
                  </>
                ) : (
                  <span className="w-1 h-1 opacity-0" />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* 날짜 클릭 팝오버 (createPortal 최상단 렌더링) */}
      {mounted &&
        selectedDay &&
        createPortal(
          <div
            data-calendar-popover
            onClick={(e) => e.stopPropagation()}
            style={{
              top: `${selectedDay.y}px`,
              left: `${selectedDay.x}px`,
            }}
            className={`fixed z-[999999] -translate-x-1/2 w-72 p-3.5 bg-surface-container-lowest border border-outline-variant rounded-xl shadow-md text-on-surface animate-in fade-in zoom-in-95 duration-100 ${
              selectedDay.placeBelow ? "" : "-translate-y-full"
            }`}
          >
            <span
              className={`absolute left-1/2 -translate-x-1/2 border-x-[6px] border-x-transparent ${
                selectedDay.placeBelow
                  ? "-top-1.5 border-b-[6px] border-b-surface-container-lowest"
                  : "-bottom-1.5 border-t-[6px] border-t-surface-container-lowest"
              }`}
            />

            <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-outline-variant/60">
              <span className="text-xs font-bold text-on-surface flex items-center gap-1.5">
                <Calendar size={13} className="text-primary" />
                {selectedDay.dateTitle}
              </span>
              <div className="flex items-center gap-1.5">
                {selectedDay.events.length > 0 ? (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-primary/10 text-primary">
                    {selectedDay.events.length}개
                  </span>
                ) : (
                  <span className="text-[10px] text-on-surface-variant font-medium">0개</span>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedDay(null)}
                  className="p-1 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
                  title="닫기"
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
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline"
                >
                  전체 캘린더에서 일정 등록 →
                </Link>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-56 overflow-y-auto pr-0.5 scrollbar-thin">
                {Array.isArray(selectedDay?.events) &&
                  selectedDay.events.slice(0, 5).map((evt, idx) => {
                    const { isAllDay, timeText } = getEventTimeDisplay(evt, true);

                    return (
                      <div
                        key={evt._id || idx}
                        className="flex items-center justify-between gap-2 p-2 rounded-xl bg-surface-container-low/80 hover:bg-surface-container border border-outline-variant/40 transition-colors"
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span
                            style={{ backgroundColor: evt.color || "var(--primary)" }}
                            className="w-2 h-2 rounded-full shrink-0 shadow-xs ring-1 ring-background"
                          />
                          <span className="text-xs font-semibold text-on-surface truncate">
                            {evt.title}
                          </span>
                        </div>

                        {isAllDay ? (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-primary/10 text-primary shrink-0">
                            종일
                          </span>
                        ) : (
                          <span className="font-mono text-[11px] font-semibold text-on-surface-variant bg-surface-container-high px-1.5 py-0.5 rounded shrink-0">
                            {timeText}
                          </span>
                        )}
                      </div>
                    );
                  })}

                {selectedDay.events.length > 5 && (
                  <Link
                    href="/calendar"
                    onClick={() => setSelectedDay(null)}
                    className="block py-1.5 px-2 text-center text-xs font-bold text-primary hover:underline bg-primary/5 rounded-xl border border-primary/20 transition-colors mt-1"
                  >
                    +외 {selectedDay.events.length - 5}개 일정 더보기 (전체{" "}
                    {selectedDay.events.length}개) →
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
