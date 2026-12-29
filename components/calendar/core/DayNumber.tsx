"use client";

import React from "react";

interface DayNumberProps {
  day: number;
  dayOfWeek: number; // 0: 월 ... 5: 토, 6: 일
  isToday?: boolean;
  isSelected?: boolean;
  isCurrentMonth?: boolean;
  size?: "sm" | "md" | "lg";
}

/**
 * 다온큐 전역 재사용 가능 날짜 숫자 배지.
 * 미니 캘린더, 메인 캘린더, 가계부 달력 등에서 동일한 톤을 유지합니다.
 */
export function DayNumber({
  day,
  dayOfWeek,
  isToday = false,
  isSelected = false,
  isCurrentMonth = true,
  size = "md",
}: DayNumberProps) {
  const sizeClass =
    size === "sm"
      ? "w-5 h-5 text-[11px]"
      : size === "lg"
      ? "w-7 h-7 text-sm"
      : "w-6 h-6 text-xs";

  const textTone = !isCurrentMonth
    ? "text-on-surface-variant/45"
    : isToday
    ? "bg-primary text-on-primary font-semibold"
    : isSelected
    ? "bg-primary/12 text-primary font-semibold"
    : dayOfWeek === 6
    ? "text-rose-600/80 dark:text-rose-400/85"
    : dayOfWeek === 5
    ? "text-sky-600/80 dark:text-sky-400/85"
    : "text-on-surface";

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full tabular-nums leading-none transition-colors select-none ${sizeClass} ${textTone}`}
    >
      {day}
    </span>
  );
}
