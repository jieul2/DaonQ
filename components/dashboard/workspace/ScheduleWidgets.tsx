"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { CalendarEvent, getLocalDateKey, getLocalTimeStr } from "@/components/calendar/calendarTypes";
import { CustomScrollArea } from "@/components/common/CustomScrollArea";

// 오늘 일정 위젯
export function TodayScheduleWidget({ events }: { events: CalendarEvent[] }) {
  if (!events || events.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center ui-empty-state gap-2">
        <span>오늘 등록된 일정이 없습니다.</span>
        <Link href="/calendar" className="text-xs font-semibold text-primary hover:underline">
          일정 추가하기
        </Link>
      </div>
    );
  }

  return (
    <CustomScrollArea
      className="h-full flex-1"
      viewportClassName="divide-y divide-outline-variant/50 pr-1.5"
    >
      {events.map((item, idx) => {
        const isAllDay = Boolean(item?.allDay);
        const startKey = getLocalDateKey(item?.startDate);
        const endKey = getLocalDateKey(item?.endDate);
        const startTime = getLocalTimeStr(item?.startDate);
        const endTime = getLocalTimeStr(item?.endDate);
        const timeStr = isAllDay ? "종일" : startTime || "미정";
        const tagStr = isAllDay
          ? startKey && endKey && startKey !== endKey
            ? `${startKey.slice(5)}~${endKey.slice(5)}`
            : ""
          : endTime
          ? `~${endTime}`
          : "";

        return (
          <Link
            key={item?._id || idx}
            href="/calendar"
            className="flex items-center justify-between gap-3 py-2.5 hover:bg-surface-container-low/60 -mx-1.5 px-1.5 rounded-md transition-colors text-sm"
          >
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <span className="w-1 h-4 rounded-full bg-primary/80 shrink-0" />
              <span className="tabular-nums text-on-surface-variant text-xs w-10 shrink-0">
                {timeStr}
              </span>
              <span className="truncate text-on-surface font-medium">
                {item?.title || "무제 일정"}
              </span>
            </div>
            {tagStr && (
              <span className="text-[11px] tabular-nums text-on-surface-variant shrink-0">
                {tagStr}
              </span>
            )}
          </Link>
        );
      })}
    </CustomScrollArea>
  );
}

// 다가오는 일정 위젯
export function UpcomingScheduleWidget({ events }: { events: CalendarEvent[] }) {
  if (!events || events.length === 0) {
    return (
      <div className="h-full flex items-center justify-center ui-empty-state">
        예정된 일정이 없습니다.
      </div>
    );
  }

  return (
    <CustomScrollArea
      className="h-full flex-1"
      viewportClassName="divide-y divide-outline-variant/50 pr-1.5"
    >
      {events.map((evt, idx) => {
        const startKey = getLocalDateKey(evt?.startDate);
        return (
          <Link
            key={evt._id || idx}
            href="/calendar"
            className="flex items-center justify-between gap-2 text-sm py-2 hover:bg-surface-container-low/60 -mx-1.5 px-1.5 rounded-md transition-colors"
          >
            <span className="truncate text-on-surface font-medium">
              {evt?.title || "무제 일정"}
            </span>
            {startKey && (
              <span className="text-[11px] tabular-nums text-on-surface-variant shrink-0">
                {startKey.slice(5)}
              </span>
            )}
          </Link>
        );
      })}
    </CustomScrollArea>
  );
}

// D-day 위젯 (캘린더에서 isDday === true 로 지정한 일정만 표시)
export function DdayWidget({ events = [] }: { events?: CalendarEvent[] }) {
  const ddays = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const list: { id?: string; title: string; dateStr: string; diffDays: number }[] = [];

    events.forEach((evt) => {
      if (!evt.isDday) return;
      const dateStr = getLocalDateKey(evt.startDate);
      if (!dateStr) return;
      const [y, m, d] = dateStr.split("-").map(Number);
      const target = new Date(y, m - 1, d);
      const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      list.push({
        id: evt._id,
        title: evt.title,
        dateStr,
        diffDays,
      });
    });

    // 다가오는 D-Day 우선 오름차순, 지난 D-Day는 최근순
    return list
      .sort((a, b) => {
        const aFuture = a.diffDays >= 0;
        const bFuture = b.diffDays >= 0;
        if (aFuture && !bFuture) return -1;
        if (!aFuture && bFuture) return 1;
        if (aFuture) return a.diffDays - b.diffDays;
        return b.diffDays - a.diffDays;
      })
      .slice(0, 12);
  }, [events]);

  if (ddays.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center ui-empty-state gap-2 text-center">
        <span>D-Day로 지정한 일정이 없습니다.</span>
        <Link href="/calendar" className="text-xs font-semibold text-primary hover:underline">
          캘린더에서 D-Day 표시하기
        </Link>
      </div>
    );
  }

  return (
    <CustomScrollArea
      className="h-full flex-1"
      viewportClassName="divide-y divide-outline-variant/50 pr-1.5"
    >
      {ddays.map((item, idx) => {
        const isToday = item.diffDays === 0;
        const isPast = item.diffDays < 0;
        const badgeText = isToday
          ? "D-DAY"
          : isPast
          ? `D+${Math.abs(item.diffDays)}`
          : `D-${item.diffDays}`;

        return (
          <Link
            key={item.id || idx}
            href="/calendar"
            className="flex items-center justify-between gap-2 py-2 px-1.5 -mx-1.5 rounded-md hover:bg-surface-container-low/60 transition-colors text-sm"
          >
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <span
                className={`px-1.5 py-0.5 rounded-sm text-[11px] font-semibold tabular-nums shrink-0 ${
                  isToday
                    ? "bg-error-container text-error"
                    : isPast
                    ? "bg-surface-container-low text-on-surface-variant border border-outline-variant/60"
                    : "bg-primary-container text-on-primary-container"
                }`}
              >
                {badgeText}
              </span>
              <span className="truncate text-on-surface font-medium">{item.title}</span>
            </div>
            <span className="text-[11px] tabular-nums text-on-surface-variant shrink-0">
              {item.dateStr.slice(5)}
            </span>
          </Link>
        );
      })}
    </CustomScrollArea>
  );
}
