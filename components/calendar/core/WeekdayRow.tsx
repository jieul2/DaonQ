"use client";

import React from "react";

export const WEEKDAYS_SUN_START = ["일", "월", "화", "수", "목", "금", "토"] as const;
export const WEEKDAYS_MON_START = WEEKDAYS_SUN_START;

interface WeekdayRowProps {
  compact?: boolean;
  className?: string;
}

/**
 * 다온큐 전역 재사용 가능 요일 헤더 (일~토).
 * 과한 원색 없이 차분한 톤으로 주말을 구분합니다.
 */
export function WeekdayRow({ compact = false, className = "" }: WeekdayRowProps) {
  return (
    <div
      className={`grid grid-cols-7 text-center select-none ${
        compact ? "py-1 text-[11px]" : "py-2 text-xs border-b border-outline-variant/70"
      } font-medium text-on-surface-variant ${className}`}
    >
      {WEEKDAYS_SUN_START.map((label, idx) => (
        <span
          key={label}
          className={
            idx === 0
              ? "text-rose-600/75 dark:text-rose-400/80"
              : idx === 6
              ? "text-sky-600/75 dark:text-sky-400/80"
              : ""
          }
        >
          {label}
        </span>
      ))}
    </div>
  );
}
