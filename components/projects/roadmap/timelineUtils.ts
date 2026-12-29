import { RoadmapItem } from "@/lib/roadmapTypes";
import { BarPosition, TimelineDay, WeekGroup } from "./types";

const DAY_NAMES = ["일", "월", "화", "수", "목", "금", "토"] as const;

export function generateId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

/** YYYY-MM-DD 문자열을 타임존 오차 없는 로컬 Date로 파싱 */
export function parseLocalDate(dateStr: string): Date {
  const parts = dateStr.split("-").map((v) => Number(v));
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }
  const fallback = new Date(dateStr);
  return Number.isNaN(fallback.getTime()) ? new Date() : fallback;
}

/** 로컬 날짜 기준 YYYY-MM-DD 반환 */
export function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** 오늘 기준으로 기본 프로젝트 기간(오늘 ~ 27일 뒤, 총 4주) 반환 */
export function getDefaultProjectPeriod(): { startDate: string; endDate: string } {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 27);
  return {
    startDate: formatLocalDate(start),
    endDate: formatLocalDate(end),
  };
}

/** 두 날짜 문자열 사이의 일수 차이 (포함: 같은 날 = 1일) */
export function getDurationDays(startDate: string, endDate: string): number {
  const s = parseLocalDate(startDate);
  const e = parseLocalDate(endDate);
  const diff = Math.round((e.getTime() - s.getTime()) / 86400000);
  return Math.max(1, diff + 1);
}

/** ISO-8601 기준 주차 번호 계산 */
export function getIsoWeekNumber(date: Date): number {
  const tmp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  return Math.ceil(((tmp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

/** 마일스톤 바가 잘리지 않도록 프로젝트 기간과 항목 기간의 합집합 범위를 계산 */
export function computeEffectiveRange(
  projectStart: string,
  projectEnd: string,
  items: RoadmapItem[]
): { rangeStart: string; rangeEnd: string } {
  const defaults = getDefaultProjectPeriod();
  let minStr = projectStart || defaults.startDate;
  let maxStr = projectEnd || defaults.endDate;
  if (minStr > maxStr) {
    const tmp = minStr;
    minStr = maxStr;
    maxStr = tmp;
  }
  for (const it of items) {
    if (it.startDate && it.startDate < minStr) minStr = it.startDate;
    if (it.endDate && it.endDate > maxStr) maxStr = it.endDate;
  }
  return { rangeStart: minStr, rangeEnd: maxStr };
}

/** 타임라인 날짜 배열 생성 (실제 오늘 기준 isToday 계산, 과도한 범위는 안전 제한) */
export function buildTimelineDays(startDate: string, endDate: string): TimelineDay[] {
  const start = parseLocalDate(startDate);
  const end = parseLocalDate(endDate);
  const todayStr = formatLocalDate(new Date());

  const firstDay = new Date(start);
  firstDay.setDate(firstDay.getDate() - 3);
  const lastDay = new Date(end);
  lastDay.setDate(lastDay.getDate() + 3);

  // 너무 긴 프로젝트(예: 2년 이상)로 DOM 폭주 방지: 최대 366일
  const maxEnd = new Date(firstDay);
  maxEnd.setDate(maxEnd.getDate() + 365);
  if (lastDay > maxEnd) lastDay.setTime(maxEnd.getTime());

  const days: TimelineDay[] = [];
  const cur = new Date(firstDay);

  while (cur <= lastDay) {
    const dateStr = formatLocalDate(cur);
    const dow = cur.getDay();
    days.push({
      dateStr,
      dayNum: cur.getDate(),
      dayOfWeek: DAY_NAMES[dow],
      isWeekend: dow === 0 || dow === 6,
      isToday: dateStr === todayStr,
      month: cur.getMonth() + 1,
      year: cur.getFullYear(),
    });
    cur.setDate(cur.getDate() + 1);
  }

  return days;
}

export function getMonthLabel(timelineDays: TimelineDay[]): string {
  if (timelineDays.length === 0) {
    const now = new Date();
    return `${now.getFullYear()}년 ${now.getMonth() + 1}월`;
  }
  const first = timelineDays[0];
  const last = timelineDays[timelineDays.length - 1];
  if (first.year === last.year && first.month === last.month) {
    return `${first.year}년 ${first.month}월`;
  }
  if (first.year === last.year) {
    return `${first.year}년 ${first.month}월 – ${last.month}월`;
  }
  return `${first.year}년 ${first.month}월 – ${last.year}년 ${last.month}월`;
}

export function buildWeeksGroup(timelineDays: TimelineDay[]): WeekGroup[] {
  if (timelineDays.length === 0) return [];
  const groups: WeekGroup[] = [];
  let bucket: TimelineDay[] = [];

  for (let i = 0; i < timelineDays.length; i++) {
    const day = timelineDays[i];
    bucket.push(day);
    const isEnd = day.dayOfWeek === "일" || i === timelineDays.length - 1;
    if (isEnd && bucket.length > 0) {
      const first = bucket[0];
      const last = bucket[bucket.length - 1];
      const weekNum = getIsoWeekNumber(parseLocalDate(first.dateStr));
      const range =
        first.month === last.month
          ? `${first.month}.${first.dayNum}–${last.dayNum}`
          : `${first.month}.${first.dayNum}–${last.month}.${last.dayNum}`;
      groups.push({
        label: `${weekNum}주 · ${range}`,
        count: bucket.length,
      });
      bucket = [];
    }
  }

  return groups;
}

export function computeBarPosition(
  timelineDays: TimelineDay[],
  dayWidth: number,
  startDate: string,
  endDate: string
): BarPosition | null {
  if (timelineDays.length === 0) return null;
  const firstStr = timelineDays[0].dateStr;
  const lastStr = timelineDays[timelineDays.length - 1].dateStr;

  if (endDate < firstStr || startDate > lastStr) return null;

  const startIdxRaw = timelineDays.findIndex((d) => d.dateStr === startDate);
  const endIdxRaw = timelineDays.findIndex((d) => d.dateStr === endDate);

  const actualStart = startIdxRaw === -1 ? 0 : startIdxRaw;
  const actualEnd = endIdxRaw === -1 ? timelineDays.length - 1 : endIdxRaw;
  if (actualEnd < actualStart) return null;

  const left = actualStart * dayWidth + 2;
  const spanDays = Math.max(1, actualEnd - actualStart + 1);
  const width = Math.max(dayWidth - 4, spanDays * dayWidth - 4);

  return { left, width, spanDays };
}

export function formatShortDate(dateStr?: string): string {
  if (!dateStr) return "-";
  return dateStr.replace(/-/g, ".");
}

export function addDays(dateStr: string, days: number): string {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + days);
  return formatLocalDate(d);
}
