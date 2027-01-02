"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { formatDateKey, parseDateOnly } from "../calendarTypes";
import { DayNumber } from "./DayNumber";
import { WEEKDAYS_MON_START, WeekdayRow } from "./WeekdayRow";

interface DatePickerFieldProps {
  value: string; // "YYYY-MM-DD"
  onChange: (nextDateKey: string) => void;
  ariaLabel?: string;
}

function formatKoreanDisplay(dateKey: string): string {
  const d = parseDateOnly(dateKey);
  if (Number.isNaN(d.getTime())) return dateKey;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const dowMon = (d.getDay() + 6) % 7;
  return `${y}.${m}.${day} (${WEEKDAYS_MON_START[dowMon]})`;
}

function buildGridDays(viewYear: number, viewMonth: number) {
  const first = new Date(viewYear, viewMonth, 1);
  const startDowMon = (first.getDay() + 6) % 7;
  const startDate = new Date(viewYear, viewMonth, 1 - startDowMon);
  const cells: Array<{
    date: Date;
    dateKey: string;
    dayNumber: number;
    dayOfWeek: number;
    isCurrentMonth: boolean;
  }> = [];

  for (let i = 0; i < 42; i++) {
    const d = new Date(startDate);
    d.setDate(startDate.getDate() + i);
    cells.push({
      date: d,
      dateKey: formatDateKey(d),
      dayNumber: d.getDate(),
      dayOfWeek: i % 7,
      isCurrentMonth: d.getMonth() === viewMonth,
    });
  }
  return cells;
}

export function DatePickerField({
  value,
  onChange,
  ariaLabel = "날짜 선택",
}: DatePickerFieldProps) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  const selectedDate = useMemo(() => {
    const parsed = parseDateOnly(value);
    return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  }, [value]);

  const [viewYear, setViewYear] = useState(selectedDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(selectedDate.getMonth());
  const todayKey = useMemo(() => formatDateKey(new Date()), []);

  const cells = useMemo(() => buildGridDays(viewYear, viewMonth), [viewYear, viewMonth]);

  useEffect(() => {
    if (!isOpen) return;
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (btnRef.current?.contains(target) || popRef.current?.contains(target)) return;
      setIsOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [isOpen]);

  const handleToggle = () => {
    if (isOpen) {
      setIsOpen(false);
      return;
    }
    setViewYear(selectedDate.getFullYear());
    setViewMonth(selectedDate.getMonth());
    const rect = btnRef.current?.getBoundingClientRect();
    if (rect) {
      const popW = 264;
      const popH = 292;
      const left = Math.max(8, Math.min(window.innerWidth - popW - 8, rect.left));
      const openAbove = rect.bottom + popH > window.innerHeight - 12 && rect.top > popH + 12;
      const top = openAbove ? Math.max(8, rect.top - popH - 6) : rect.bottom + 6;
      setPos({ top, left });
    }
    setIsOpen(true);
  };

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={handleToggle}
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        className={`w-full inline-flex items-center gap-2 px-2.5 py-2 rounded-md border text-xs tabular-nums transition-colors cursor-pointer ${
          isOpen
            ? "border-primary bg-surface-container-lowest ring-2 ring-primary/20 text-on-surface"
            : "border-outline-variant bg-surface-container-low hover:border-primary/50 text-on-surface"
        }`}
      >
        <CalendarIcon size={13} className="text-on-surface-variant shrink-0" />
        <span className="truncate font-medium">{formatKoreanDisplay(value)}</span>
      </button>

      {isOpen &&
        pos &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popRef}
            style={{ top: `${pos.top}px`, left: `${pos.left}px` }}
            onClick={(e) => e.stopPropagation()}
            className="fixed w-[264px] rounded-lg border border-outline-variant bg-surface-container-lowest shadow-md p-2.5 z-[9999] space-y-2 select-none"
          >
            <div className="flex items-center justify-between gap-1">
              <button
                type="button"
                onClick={goPrevMonth}
                aria-label="이전 달"
                className="p-1 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low cursor-pointer"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="text-xs font-semibold text-on-surface tabular-nums">
                {viewYear}년 {viewMonth + 1}월
              </span>
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => {
                    onChange(todayKey);
                    setIsOpen(false);
                  }}
                  className="px-1.5 py-0.5 rounded text-[11px] font-medium text-primary hover:bg-primary/10 cursor-pointer"
                >
                  오늘
                </button>
                <button
                  type="button"
                  onClick={goNextMonth}
                  aria-label="다음 달"
                  className="p-1 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low cursor-pointer"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>

            <WeekdayRow compact />

            <div className="grid grid-cols-7 gap-y-0.5">
              {cells.map((cell) => {
                const isSelected = cell.dateKey === value;
                const isToday = cell.dateKey === todayKey;
                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    onClick={() => {
                      onChange(cell.dateKey);
                      setIsOpen(false);
                    }}
                    className="h-7 flex items-center justify-center rounded-md hover:bg-surface-container-low cursor-pointer transition-colors"
                  >
                    <DayNumber
                      day={cell.dayNumber}
                      dayOfWeek={cell.dayOfWeek}
                      isCurrentMonth={cell.isCurrentMonth}
                      isToday={isToday}
                      isSelected={isSelected && !isToday}
                      size="sm"
                    />
                  </button>
                );
              })}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
