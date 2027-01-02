import {
  CalendarEvent,
  DayCellData,
  compareEventsAllDayFirst,
  formatDateKey,
  getLocalDateKey,
  getLocalTimeStr,
  parseDateOnly,
  getDaysDiff,
  getSundayBasedDayOfWeek,
} from "../calendarTypes";
import type {
  DragPreviewState,
  SkeletonSegment,
  SpanningTrackSegment,
} from "./types";

/**
 * 일요일 시작 7일 단위 주(Week) 배열 생성 (35칸 또는 42칸)
 */
export function buildMonthWeeks(year: number, month: number): DayCellData[][] {
  const firstDay = new Date(year, month, 1);
  const startDayOfWeek = getSundayBasedDayOfWeek(firstDay); // 0(일) ~ 6(토)
  const lastDate = new Date(year, month + 1, 0).getDate();
  const prevMonthLastDate = new Date(year, month, 0).getDate();

  const allDays: DayCellData[] = [];

  for (let i = startDayOfWeek - 1; i >= 0; i--) {
    const d = new Date(year, month - 1, prevMonthLastDate - i);
    allDays.push({
      date: d,
      dateKey: formatDateKey(d),
      isCurrentMonth: false,
      dayNumber: prevMonthLastDate - i,
      dayOfWeek: getSundayBasedDayOfWeek(d),
    });
  }

  for (let i = 1; i <= lastDate; i++) {
    const d = new Date(year, month, i);
    allDays.push({
      date: d,
      dateKey: formatDateKey(d),
      isCurrentMonth: true,
      dayNumber: i,
      dayOfWeek: getSundayBasedDayOfWeek(d),
    });
  }

  const remaining = (7 - (allDays.length % 7)) % 7;
  for (let i = 1; i <= remaining; i++) {
    const d = new Date(year, month + 1, i);
    allDays.push({
      date: d,
      dateKey: formatDateKey(d),
      isCurrentMonth: false,
      dayNumber: i,
      dayOfWeek: getSundayBasedDayOfWeek(d),
    });
  }

  const chunked: DayCellData[][] = [];
  for (let i = 0; i < allDays.length; i += 7) {
    chunked.push(allDays.slice(i, i + 7));
  }
  return chunked;
}

/**
 * DND 드래그 중 실시간 목표 일자 및 스켈레톤 프리뷰 범위 계산
 */
export function computeDragPreview(
  draggingEvent: CalendarEvent | null,
  dragOverDate: string | null,
  dragGrabDateKey: string | null
): DragPreviewState | null {
  if (!draggingEvent || !dragOverDate) return null;
  const origStartKey = getLocalDateKey(draggingEvent.startDate);
  const origEndKey = getLocalDateKey(draggingEvent.endDate);
  const durationDays = Math.max(1, getDaysDiff(origStartKey, origEndKey) + 1);

  const grabKey = dragGrabDateKey || origStartKey;
  const dayDiff = getDaysDiff(grabKey, dragOverDate);

  const targetStartDate = parseDateOnly(origStartKey);
  targetStartDate.setDate(targetStartDate.getDate() + dayDiff);
  const startKey = formatDateKey(targetStartDate);

  const targetEndDate = parseDateOnly(startKey);
  targetEndDate.setDate(targetEndDate.getDate() + durationDays - 1);
  const endKey = formatDateKey(targetEndDate);

  return {
    startKey,
    endKey,
    dayDiff,
    title: draggingEvent.title,
    color: draggingEvent.color,
  };
}

/**
 * 특정 주(weekDays)에 걸치는 DND 스켈레톤 프리뷰 세그먼트 계산
 */
export function computeSkeletonSegment(
  dragPreview: DragPreviewState | null,
  weekDays: DayCellData[]
): SkeletonSegment | null {
  if (!dragPreview || weekDays.length < 7) return null;

  const weekStartKey = weekDays[0].dateKey;
  const weekEndKey = weekDays[6].dateKey;
  const { startKey: pStart, endKey: pEnd } = dragPreview;

  if (pStart <= weekEndKey && pEnd >= weekStartKey) {
    const effStart = pStart < weekStartKey ? weekStartKey : pStart;
    const effEnd = pEnd > weekEndKey ? weekEndKey : pEnd;
    const startCol = weekDays.findIndex((d) => d.dateKey === effStart) + 1;
    const endCol = weekDays.findIndex((d) => d.dateKey === effEnd) + 1;
    if (startCol >= 1 && endCol >= 1) {
      return {
        startCol,
        endCol,
        isContinuationFromPrev: pStart < weekStartKey,
        isContinuationToNext: pEnd > weekEndKey,
      };
    }
  }
  return null;
}

/**
 * 날짜별 일정 맵핑 (팝오버 및 단일 일정 뷰용)
 */
export function buildEventsByDateMap(
  events: CalendarEvent[]
): Map<string, CalendarEvent[]> {
  const map = new Map<string, CalendarEvent[]>();
  events.forEach((evt) => {
    const startKey = getLocalDateKey(evt.startDate);
    const endKey = getLocalDateKey(evt.endDate);

    const cur = parseDateOnly(startKey);
    const end = parseDateOnly(endKey);

    while (cur.getTime() <= end.getTime()) {
      const key = formatDateKey(cur);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(evt);
      cur.setDate(cur.getDate() + 1);
    }
  });
  map.forEach((list) => {
    list.sort(compareEventsAllDayFirst);
  });
  return map;
}

/**
 * 시간 성분을 보존하며 로컬 타임존 일치 ISO 시작/종료 일시 계산
 */
export function buildUpdatedDateRangeIso(
  event: CalendarEvent,
  newStartKey: string,
  newEndKey: string
): { startDate: string; endDate: string } {
  const safeEndKey = newEndKey < newStartKey ? newStartKey : newEndKey;
  if (event.allDay) {
    const localStartDate = new Date(`${newStartKey}T00:00:00`);
    const localEndDate = new Date(`${safeEndKey}T23:59:59`);
    return {
      startDate: localStartDate.toISOString(),
      endDate: localEndDate.toISOString(),
    };
  }

  // Always parse via browser local timezone (never slice raw UTC ISO strings)
  const startHm = getLocalTimeStr(event.startDate) || "09:00";
  const endHm = getLocalTimeStr(event.endDate) || "10:00";

  const localStartDate = new Date(`${newStartKey}T${startHm}:00`);
  let localEndDate = new Date(`${safeEndKey}T${endHm}:00`);

  if (localEndDate.getTime() <= localStartDate.getTime()) {
    localEndDate = new Date(localStartDate.getTime() + 60 * 60 * 1000);
  }

  return {
    startDate: localStartDate.toISOString(),
    endDate: localEndDate.toISOString(),
  };
}

/**
 * 주(Week) 단위 캘린더 막대 정렬 및 Row 0 우선 행 할당 알고리즘
 * - 1순위: 이번 주 내 유효 시작 날짜 오름차순
 * - 2순위: 전체 기간(Duration) 내림차순
 * - 3순위: 전체 종료일 내림차순
 * - 4순위: 전체 시작일 오름차순
 * - 5순위: 제목 사전순
 */
export function computeWeekSpanningTracks(
  days: DayCellData[],
  events: CalendarEvent[]
): { trackCount: number; segments: SpanningTrackSegment[] } {
  const weekStartKey = days[0].dateKey;
  const weekEndKey = days[6].dateKey;

  const weekEvents = events.filter((evt) => {
    const sKey = getLocalDateKey(evt.startDate);
    const eKey = getLocalDateKey(evt.endDate);
    return sKey <= weekEndKey && eKey >= weekStartKey;
  });

  const sorted = [...weekEvents].sort((a, b) => {
    const sA = getLocalDateKey(a.startDate);
    const eA = getLocalDateKey(a.endDate);
    const sB = getLocalDateKey(b.startDate);
    const eB = getLocalDateKey(b.endDate);

    const effectiveStartA = sA < weekStartKey ? weekStartKey : sA;
    const effectiveStartB = sB < weekStartKey ? weekStartKey : sB;

    const allDayA = Boolean(a.allDay);
    const allDayB = Boolean(b.allDay);
    if (allDayA !== allDayB) {
      return allDayA ? -1 : 1;
    }

    if (effectiveStartA !== effectiveStartB) {
      return effectiveStartA.localeCompare(effectiveStartB);
    }

    const durationA = Math.max(1, getDaysDiff(sA, eA) + 1);
    const durationB = Math.max(1, getDaysDiff(sB, eB) + 1);
    if (durationB !== durationA) {
      return durationB - durationA;
    }

    if (eA !== eB) {
      return eB.localeCompare(eA);
    }

    if (sA !== sB) {
      return sA.localeCompare(sB);
    }

    return a.title.localeCompare(b.title);
  });

  const rowOccupancy: boolean[][] = [];
  const segments: SpanningTrackSegment[] = [];

  for (const evt of sorted) {
    const sKey = getLocalDateKey(evt.startDate);
    const eKey = getLocalDateKey(evt.endDate);

    const isContinuationFromPrev = sKey < weekStartKey;
    const isContinuationToNext = eKey > weekEndKey;

    const startIdx = isContinuationFromPrev
      ? 0
      : days.findIndex((d) => d.dateKey === sKey);
    const endIdx = isContinuationToNext
      ? 6
      : days.findIndex((d) => d.dateKey === eKey);

    const startCol = Math.max(1, (startIdx === -1 ? 0 : startIdx) + 1);
    const endCol = Math.max(startCol, (endIdx === -1 ? 6 : endIdx) + 1);
    const colSpan = endCol - startCol + 1;

    let assignedRow = -1;
    for (let r = 0; r < rowOccupancy.length; r++) {
      let hasCollision = false;
      for (let c = startCol; c <= endCol; c++) {
        if (rowOccupancy[r][c]) {
          hasCollision = true;
          break;
        }
      }
      if (!hasCollision) {
        assignedRow = r;
        break;
      }
    }

    if (assignedRow === -1) {
      assignedRow = rowOccupancy.length;
      rowOccupancy.push(new Array(8).fill(false));
    }

    for (let c = startCol; c <= endCol; c++) {
      rowOccupancy[assignedRow][c] = true;
    }

    segments.push({
      evt,
      startCol,
      endCol,
      colSpan,
      isContinuationFromPrev,
      isContinuationToNext,
      trackIndex: assignedRow,
    });
  }

  return {
    trackCount: Math.max(1, rowOccupancy.length),
    segments,
  };
}
