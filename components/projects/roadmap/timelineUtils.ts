import { BarPosition, TimelineDay, WeekGroup } from "./types";

const DAY_NAMES = ["일", "월", "화", "수", "목", "금", "토"] as const;

export function generateId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * YYYY-MM-DD 문자열을 타임존 오차 없는 로컬 Date 객체로 파싱합니다.
 */
export function parseLocalDate(dateStr: string): Date {
  const parts = dateStr.split("-").map((v) => Number(v));
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }
  return new Date(dateStr);
}

/**
 * 로컬 날짜 기준 YYYY-MM-DD 문자열을 반환합니다.
 */
export function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function buildTimelineDays(startDate: string, endDate: string): TimelineDay[] {
  const start = parseLocalDate(startDate);
  const end = parseLocalDate(endDate);

  // 시작일 이전 4일 ~ 종료일 이후 3일 여유 구간 포함
  const firstDay = new Date(start);
  firstDay.setDate(firstDay.getDate() - 4);
  const lastDay = new Date(end);
  lastDay.setDate(lastDay.getDate() + 3);

  const days: TimelineDay[] = [];
  const cur = new Date(firstDay);

  while (cur <= lastDay) {
    const dateStr = formatLocalDate(cur);
    const isToday = cur.getMonth() === 10 && cur.getDate() === 4;

    days.push({
      dateStr,
      dayNum: cur.getDate(),
      dayOfWeek: DAY_NAMES[cur.getDay()],
      isToday,
    });

    cur.setDate(cur.getDate() + 1);
  }

  return days;
}

export function getMonthLabel(timelineDays: TimelineDay[]): string {
  if (timelineDays.length > 0) {
    const midDay = timelineDays[Math.floor(timelineDays.length / 2)];
    const parts = midDay.dateStr.split("-");
    return `${parts[0]}년 ${parseInt(parts[1], 10)}월`;
  }
  return "2026년 10월";
}

export function buildWeeksGroup(timelineDays: TimelineDay[]): WeekGroup[] {
  if (timelineDays.length === 0) return [];
  const groups: WeekGroup[] = [];
  let currentWeekNum = 42;
  let currentCount = 0;
  let weekStartDay: { month: number; day: number } | null = null;
  let weekEndDay: { month: number; day: number } | null = null;

  timelineDays.forEach((day, idx) => {
    const parts = day.dateStr.split("-");
    const m = parseInt(parts[1], 10);
    const d = parseInt(parts[2], 10);

    if (!weekStartDay) {
      weekStartDay = { month: m, day: d };
    }
    weekEndDay = { month: m, day: d };
    currentCount++;

    if (day.dayOfWeek === "토" || idx === timelineDays.length - 1) {
      let dateRangeStr = "";
      if (weekStartDay && weekEndDay) {
        if (weekStartDay.month === weekEndDay.month) {
          dateRangeStr = ` ${weekStartDay.month}월 ${weekStartDay.day} - ${weekEndDay.day}`;
        } else {
          dateRangeStr = ` ${weekStartDay.month}월 ${weekStartDay.day} - ${weekEndDay.month}월 ${weekEndDay.day}`;
        }
      }
      groups.push({
        label: `${currentWeekNum}주차${dateRangeStr}`,
        count: currentCount,
      });
      currentWeekNum++;
      currentCount = 0;
      weekStartDay = null;
      weekEndDay = null;
    }
  });

  return groups;
}

export function computeBarPosition(
  timelineDays: TimelineDay[],
  dayWidth: number,
  startDate: string,
  endDate: string
): BarPosition | null {
  const startIndex = timelineDays.findIndex((d) => d.dateStr === startDate);
  const endIndex = timelineDays.findIndex((d) => d.dateStr === endDate);

  if (startIndex === -1 && endIndex === -1) return null;

  const actualStart = Math.max(0, startIndex === -1 ? 0 : startIndex);
  const actualEnd = Math.min(
    timelineDays.length - 1,
    endIndex === -1 ? timelineDays.length - 1 : endIndex
  );

  const left = actualStart * dayWidth + 2;
  const spanDays = Math.max(1, actualEnd - actualStart + 1);
  const width = Math.max(dayWidth - 4, spanDays * dayWidth - 4);

  return { left, width, spanDays };
}
