"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { GraduationCap, ArrowRight } from "lucide-react";
import { CalendarEvent, getLocalDateKey, getLocalTimeStr } from "@/components/calendar/calendarTypes";
import { CustomScrollArea } from "@/components/common/CustomScrollArea";

// 오늘 일정 위젯 (DB 연동)
export function TodayScheduleWidget({ events }: { events: CalendarEvent[] }) {
  if (!events || events.length === 0) {
    return (
      <div className="h-full flex items-center justify-center ui-empty-state">
        오늘 일정이 없습니다.
      </div>
    );
  }

  return (
    <CustomScrollArea className="h-full flex-1" viewportClassName="space-y-1.5 pr-1.5">
      {events.map((item, idx) => {
        const isAllDay = Boolean(item?.allDay);
        const startKey = getLocalDateKey(item?.startDate);
        const endKey = getLocalDateKey(item?.endDate);
        const startTime = getLocalTimeStr(item?.startDate);
        const endTime = getLocalTimeStr(item?.endDate);
        const timeStr = isAllDay ? "종일" : startTime || "시간 미정";
        const tagStr = isAllDay
          ? startKey && endKey && startKey !== endKey
            ? `${typeof startKey === "string" ? startKey.slice(5) : ""}~${typeof endKey === "string" ? endKey.slice(5) : ""}`
            : ""
          : endTime
          ? `~${endTime}`
          : "";

        return (
          <div
            key={item?._id || idx}
            className="flex items-center justify-between py-2 border-b border-outline-variant/40 last:border-b-0 text-xs sm:text-sm"
          >
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <span className="font-mono text-on-surface-variant text-[11px] w-9 shrink-0">
                {timeStr}
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
              <span className="truncate text-on-surface font-medium">
                {item?.title || "무제 일정"}
              </span>
            </div>
            {tagStr && (
              <span className="text-[11px] font-mono text-on-surface-variant shrink-0 ml-1.5">
                {tagStr}
              </span>
            )}
          </div>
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
        다가오는 일정이 없습니다.
      </div>
    );
  }

  return (
    <CustomScrollArea className="h-full flex-1" viewportClassName="space-y-1.5 pr-1.5">
      {events.map((evt, idx) => {
        const startKey = getLocalDateKey(evt?.startDate);
        return (
          <div
            key={idx}
            className="flex items-center justify-between text-xs sm:text-sm py-2 border-b border-outline-variant/30 last:border-b-0"
          >
            <div className="flex items-center gap-2 truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
              <span className="truncate text-on-surface font-medium">
                {evt?.title || "무제 일정"}
              </span>
            </div>
            {startKey && typeof startKey === "string" && (
              <span className="text-[11px] font-mono text-on-surface-variant shrink-0">
                {startKey.slice(5)}
              </span>
            )}
          </div>
        );
      })}
    </CustomScrollArea>
  );
}

// D-day 위젯 (실제 캘린더 일정 및 시험/프로젝트 D-day 실시간 연동)
export function DdayWidget({ events = [] }: { events?: CalendarEvent[] }) {
  const ddays = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const list: { title: string; dateStr: string; diffDays: number }[] = [];

    events.forEach((evt) => {
      const target = new Date(evt.startDate);
      target.setHours(0, 0, 0, 0);
      const diffTime = target.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      if (diffDays >= -7) {
        list.push({
          title: evt.title,
          dateStr: getLocalDateKey(evt.startDate),
          diffDays,
        });
      }
    });

    if (list.length === 0) {
      list.push(
        { title: "2026 정보처리기사 실기시험", dateStr: "2026-11-28", diffDays: 20 },
        { title: "DaonQ 2.0 정식 릴리즈", dateStr: "2026-11-30", diffDays: 22 }
      );
    }

    return list.sort((a, b) => a.diffDays - b.diffDays).slice(0, 20);
  }, [events]);

  return (
    <CustomScrollArea className="h-full flex-1" viewportClassName="space-y-1.5 pr-1.5">
      {ddays.map((item, idx) => {
        const isDDay = item.diffDays === 0;
        const isPast = item.diffDays < 0;
        const badgeText = isDDay
          ? "D-DAY"
          : isPast
          ? `D+${Math.abs(item.diffDays)}`
          : `D-${item.diffDays}`;
        const badgeColor = isDDay
          ? "bg-rose-500 text-white font-bold"
          : isPast
          ? "bg-surface-container-high text-on-surface-variant font-mono"
          : "bg-primary text-on-primary font-mono font-bold";

        return (
          <div
            key={idx}
            className="flex items-center justify-between py-2 border-b border-outline-variant/40 last:border-b-0 text-xs sm:text-sm"
          >
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <span className={`px-2 py-0.5 rounded-lg text-xs leading-none shrink-0 ${badgeColor}`}>
                {badgeText}
              </span>
              <span className="truncate text-on-surface font-semibold">{item.title}</span>
            </div>
            <span className="text-[11px] font-mono text-on-surface-variant shrink-0 ml-1.5">
              {typeof item.dateStr === "string" ? item.dateStr.slice(5) : ""}
            </span>
          </div>
        );
      })}
    </CustomScrollArea>
  );
}

// 퀵 기출문제 풀이 위젯
export function QuickExamWidget() {
  return (
    <div className="h-full flex flex-col justify-between py-1">
      <div>
        <div className="font-bold text-sm text-on-surface">정보처리기사 실전 모의고사</div>
        <p className="text-xs text-on-surface-variant mt-1 font-light">
          최근 자주 틀린 오답 노트와 핵심 기출을 바로 풀어보세요.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 my-2 text-center">
        <div className="bg-surface-container-low border border-outline-variant/60 rounded-xl p-2.5">
          <div className="text-[11px] text-on-surface-variant font-medium">실전 대비</div>
          <div className="text-sm font-bold text-primary font-mono mt-0.5">기출 100제</div>
        </div>
        <div className="bg-surface-container-low border border-outline-variant/60 rounded-xl p-2.5">
          <div className="text-[11px] text-on-surface-variant font-medium">목표 합격선</div>
          <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400 font-mono mt-0.5">
            80점 이상
          </div>
        </div>
      </div>

      <Link
        href="/exam/subject"
        className="w-full py-2 bg-primary text-on-primary font-bold rounded-lg text-xs sm:text-sm flex items-center justify-center gap-1.5 hover:opacity-90 shadow-xs transition-opacity"
      >
        <GraduationCap size={15} />
        <span>바로 문제 풀기</span>
        <ArrowRight size={13} />
      </Link>
    </div>
  );
}
