export interface CalendarEvent {
  _id?: string;
  title: string;
  description?: string;
  location?: string;
  startDate: string; // "YYYY-MM-DD" or "YYYY-MM-DDTHH:mm"
  endDate: string;   // "YYYY-MM-DD" or "YYYY-MM-DDTHH:mm"
  allDay: boolean;
  category?: string;
  color?: string;
  authorEmail?: string;
  isTodo?: boolean;
  isCompleted?: boolean;
  isDday?: boolean;
  recurrence?: string;
  source?: "local" | "google" | "icloud";
  googleEventId?: string;
  googleCalendarId?: string;
  googleEventType?: string;
  googleHtmlLink?: string;
  syncToGoogle?: boolean;
  icloudUid?: string;
  icloudUrl?: string;
  icloudCalendarUrl?: string;
  icloudCalendarName?: string;
  icloudEtag?: string;
  icloudUpdatedAt?: string;
  icloudSequence?: number;
  syncToICloud?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ICloudCalendarListItem {
  url: string;
  displayName: string;
  ctag?: string;
  color?: string;
  readOnly?: boolean;
}

export interface ICloudSelectedCalendar {
  url: string;
  name: string;
  color?: string;
}

export interface ICloudCalendarStatus {
  connected: boolean;
  appleId?: string;
  calendarUrl: string;
  calendarName?: string;
  selectedCalendars?: ICloudSelectedCalendar[];
  lastSyncedAt?: string | null;
  autoSync: boolean;
  calendars?: ICloudCalendarListItem[];
}

export interface GoogleCalendarListItem {
  id: string;
  summary: string;
  primary?: boolean;
  accessRole?: string;
  backgroundColor?: string;
}

export interface GoogleCalendarStatus {
  connected: boolean;
  googleEmail?: string;
  calendarId: string;
  lastSyncedAt?: string | null;
  autoSync: boolean;
  calendars?: GoogleCalendarListItem[];
}

export interface CalendarCategory {
  id: string;
  label: string;
  color: string;
  textColor?: string;
  enabled?: boolean;
  readOnly?: boolean;
  icloudCalendarUrl?: string;
  icloudCalendarName?: string;
}

export interface CalendarCategoryPreferences {
  showDefaultCategories: boolean;
  syncBuiltinCategoriesToICloud: boolean;
  prefixBuiltinCategoryTag: boolean;
  builtinICloudCalendarUrl: string;
  builtinICloudCalendarName: string;
  defaultCategories: CalendarCategory[];
}

export type CalendarViewMode = "month" | "week" | "day" | "list";

export interface DayCellData {
  date: Date;
  dateKey: string;
  isCurrentMonth: boolean;
  dayNumber: number;
  dayOfWeek: number; // 0: 월, 6: 일
}

// 사진 2 스타일의 은은하고 세련된 웜 앰버/코퍼/파스텔 카테고리 팔레트
export const DEFAULT_CATEGORIES: CalendarCategory[] = [
  { id: "work", label: "업무/학습", color: "#d97706" }, // 웜 앰버/코퍼 (사진2 스타일)
  { id: "meeting", label: "회의/스터디", color: "#0284c7" }, // 차분한 스카이블루
  { id: "personal", label: "개인 일정", color: "#10b981" }, // 에메랄드
  { id: "reminder", label: "할 일/체크", color: "#f43f5e" }, // 로즈
  { id: "project", label: "프로젝트", color: "#8b5cf6" }, // 바이올렛
];

export function getICloudCategories(
  icloudStatus: ICloudCalendarStatus | null,
  events: CalendarEvent[] = [],
): CalendarCategory[] {
  const byUrl = new Map<string, CalendarCategory>();
  const readOnlyByUrl = new Map<string, boolean>();
  for (const cal of icloudStatus?.calendars || []) {
    if (cal?.url) readOnlyByUrl.set(cal.url, Boolean(cal.readOnly));
  }

  for (const cal of icloudStatus?.selectedCalendars || []) {
    if (!cal?.url) continue;
    byUrl.set(cal.url, {
      id: `icloud:${cal.url}`,
      label: cal.name || "iCloud",
      color: cal.color || "#4f46e5",
      readOnly: readOnlyByUrl.get(cal.url) === true,
      icloudCalendarUrl: cal.url,
      icloudCalendarName: cal.name || "iCloud",
    });
  }

  for (const evt of events) {
    if (!evt.icloudCalendarUrl || byUrl.has(evt.icloudCalendarUrl)) continue;
    byUrl.set(evt.icloudCalendarUrl, {
      id: `icloud:${evt.icloudCalendarUrl}`,
      label: evt.icloudCalendarName || "iCloud",
      color: evt.color || "#4f46e5",
      readOnly: readOnlyByUrl.get(evt.icloudCalendarUrl) === true,
      icloudCalendarUrl: evt.icloudCalendarUrl,
      icloudCalendarName: evt.icloudCalendarName || "iCloud",
    });
  }

  return Array.from(byUrl.values());
}

export function matchesCategoryFilter(
  evt: CalendarEvent,
  filterId: string,
): boolean {
  if (filterId === "all") return true;
  if (filterId === "local-only") {
    return !evt.icloudUid && evt.source !== "icloud";
  }
  if (filterId.startsWith("icloud:")) {
    const targetUrl = filterId.slice(7);
    return evt.icloudCalendarUrl === targetUrl || evt.category === filterId;
  }
  return (evt.category || "work") === filterId;
}

export function findEventCategory(
  evt: CalendarEvent,
  icloudCategories: CalendarCategory[] = [],
): CalendarCategory | undefined {
  if (evt.icloudCalendarUrl) {
    const matched = icloudCategories.find(
      (c) => c.icloudCalendarUrl === evt.icloudCalendarUrl,
    );
    if (matched) return matched;
  }
  if (evt.category?.startsWith("icloud:")) {
    const matched = icloudCategories.find((c) => c.id === evt.category);
    if (matched) return matched;
  }
  return (
    DEFAULT_CATEGORIES.find((c) => c.id === evt.category) ||
    DEFAULT_CATEGORIES.find(
      (c) => c.color.toLowerCase() === (evt.color || "").toLowerCase(),
    )
  );
}

// 캘린더 바 & 틴트 색상 스타일 헬퍼
export function getEventColorStyles(colorHex?: string, isDark: boolean = true) {
  const hex = (colorHex || "#d97706").toLowerCase();

  // 1. 웜 앰버 / 코퍼 / 오렌지 (기본 메인 색상)
  if (
    hex === "#d97706" ||
    hex === "#b45309" ||
    hex === "#f59e0b" ||
    hex === "#a35c3b" ||
    hex.includes("amber") ||
    hex.includes("orange")
  ) {
    return {
      bg: isDark ? "bg-amber-950/40" : "bg-amber-50/95",
      border: isDark ? "border-amber-500/40" : "border-amber-300/80",
      text: isDark ? "text-amber-100" : "text-amber-900",
      dot: isDark ? "bg-amber-400" : "bg-amber-500",
      bgRgba: isDark ? "rgba(245, 158, 11, 0.18)" : "rgba(254, 243, 199, 0.95)",
      borderRgba: isDark ? "rgba(251, 191, 36, 0.4)" : "rgba(245, 158, 11, 0.35)",
      textColor: isDark ? "#fef3c7" : "#92400e",
      accentColor: isDark ? "#fbbf24" : "#d97706",
      dotColor: isDark ? "#fbbf24" : "#f59e0b",
    };
  }

  // 2. 블루 / 스카이
  if (hex === "#0284c7" || hex === "#3b82f6" || hex.includes("blue") || hex.includes("sky")) {
    return {
      bg: isDark ? "bg-sky-950/40" : "bg-sky-50/95",
      border: isDark ? "border-sky-500/40" : "border-sky-300/80",
      text: isDark ? "text-sky-100" : "text-sky-900",
      dot: isDark ? "bg-sky-400" : "bg-sky-500",
      bgRgba: isDark ? "rgba(56, 189, 248, 0.18)" : "rgba(239, 246, 255, 0.95)",
      borderRgba: isDark ? "rgba(96, 165, 250, 0.4)" : "rgba(59, 130, 246, 0.35)",
      textColor: isDark ? "#dbeafe" : "#1e40af",
      accentColor: isDark ? "#60a5fa" : "#2563eb",
      dotColor: isDark ? "#60a5fa" : "#3b82f6",
    };
  }

  // 3. 에메랄드 / 그린
  if (hex === "#10b981" || hex === "#059669" || hex.includes("green") || hex.includes("emerald")) {
    return {
      bg: isDark ? "bg-emerald-950/40" : "bg-emerald-50/95",
      border: isDark ? "border-emerald-500/40" : "border-emerald-300/80",
      text: isDark ? "text-emerald-100" : "text-emerald-900",
      dot: isDark ? "bg-emerald-400" : "bg-emerald-500",
      bgRgba: isDark ? "rgba(16, 185, 129, 0.18)" : "rgba(236, 253, 245, 0.95)",
      borderRgba: isDark ? "rgba(52, 211, 153, 0.4)" : "rgba(16, 185, 129, 0.35)",
      textColor: isDark ? "#d1fae5" : "#065f46",
      accentColor: isDark ? "#34d399" : "#059669",
      dotColor: isDark ? "#34d399" : "#10b981",
    };
  }

  // 4. 로즈 / 레드
  if (hex === "#f43f5e" || hex === "#ef4444" || hex.includes("red") || hex.includes("rose")) {
    return {
      bg: isDark ? "bg-rose-950/40" : "bg-rose-50/95",
      border: isDark ? "border-rose-500/40" : "border-rose-300/80",
      text: isDark ? "text-rose-100" : "text-rose-900",
      dot: isDark ? "bg-rose-400" : "bg-rose-500",
      bgRgba: isDark ? "rgba(244, 63, 94, 0.18)" : "rgba(255, 241, 242, 0.95)",
      borderRgba: isDark ? "rgba(251, 113, 133, 0.4)" : "rgba(244, 63, 94, 0.35)",
      textColor: isDark ? "#ffe4e6" : "#9f1239",
      accentColor: isDark ? "#fb7185" : "#e11d48",
      dotColor: isDark ? "#fb7185" : "#f43f5e",
    };
  }

  // 5. 바이올렛 / 퍼플
  if (hex === "#8b5cf6" || hex === "#7c3aed" || hex.includes("purple") || hex.includes("violet")) {
    return {
      bg: isDark ? "bg-purple-950/40" : "bg-purple-50/95",
      border: isDark ? "border-purple-500/40" : "border-purple-300/80",
      text: isDark ? "text-purple-100" : "text-purple-900",
      dot: isDark ? "bg-purple-400" : "bg-purple-500",
      bgRgba: isDark ? "rgba(139, 92, 246, 0.18)" : "rgba(250, 245, 255, 0.95)",
      borderRgba: isDark ? "rgba(167, 139, 250, 0.4)" : "rgba(139, 92, 246, 0.35)",
      textColor: isDark ? "#ede9fe" : "#5b21b6",
      accentColor: isDark ? "#a78bfa" : "#7c3aed",
      dotColor: isDark ? "#a78bfa" : "#8b5cf6",
    };
  }

  // 6. 임의의 HEX 색상 지원 (iCloud 다중 캘린더 실제 색상 등)
  const hexMatch = hex.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hexMatch) {
    let full = hexMatch[1];
    if (full.length === 3) {
      full = full[0] + full[0] + full[1] + full[1] + full[2] + full[2];
    }
    const r = parseInt(full.slice(0, 2), 16);
    const g = parseInt(full.slice(2, 4), 16);
    const b = parseInt(full.slice(4, 6), 16);
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

    const toHex = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
    const lightTextFactor = lum > 0.45 ? 0.52 : 0.72;
    const textColor = isDark
      ? `#${toHex(r + (255 - r) * 0.68)}${toHex(g + (255 - g) * 0.68)}${toHex(b + (255 - b) * 0.68)}`
      : `#${toHex(r * lightTextFactor)}${toHex(g * lightTextFactor)}${toHex(b * lightTextFactor)}`;

    return {
      bg: "",
      border: "",
      text: "",
      dot: "",
      bgRgba: isDark ? `rgba(${r}, ${g}, ${b}, 0.2)` : `rgba(${r}, ${g}, ${b}, 0.12)`,
      borderRgba: isDark ? `rgba(${r}, ${g}, ${b}, 0.44)` : `rgba(${r}, ${g}, ${b}, 0.38)`,
      textColor,
      accentColor: `#${full}`,
      dotColor: `#${full}`,
    };
  }

  // 기본 fallback: 테마 primary 기반
  return {
    bg: isDark ? "bg-amber-950/40" : "bg-amber-50/95",
    border: isDark ? "border-amber-500/40" : "border-amber-300/80",
    text: isDark ? "text-amber-100" : "text-amber-900",
    dot: isDark ? "bg-amber-400" : "bg-amber-500",
    bgRgba: isDark ? "rgba(245, 158, 11, 0.18)" : "rgba(254, 243, 199, 0.95)",
    borderRgba: isDark ? "rgba(251, 191, 36, 0.4)" : "rgba(245, 158, 11, 0.35)",
    textColor: isDark ? "#fef3c7" : "#92400e",
    accentColor: isDark ? "#fbbf24" : "#d97706",
    dotColor: isDark ? "#fbbf24" : "#f59e0b",
  };
}

// 날짜 포맷팅 헬퍼 ("YYYY-MM-DD")
export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// 문자열 날짜(ISO 또는 "YYYY-MM-DD")를 브라우저 로컬 날짜 키("YYYY-MM-DD")로 안전하게 변환
export function getLocalDateKey(dateInput: string | Date | undefined | null): string {
  if (!dateInput) return "";
  if (dateInput instanceof Date) {
    return formatDateKey(dateInput);
  }
  const str = String(dateInput).trim();
  // 순수 "YYYY-MM-DD" 형태만 들어왔을 경우 그대로 사용
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return str;
  }
  // ISO 문자열("2026-11-04T15:00:00.000Z" 등)일 경우 Date로 파싱하여 로컬 타임존 날짜 반환
  const d = new Date(str);
  if (!isNaN(d.getTime())) {
    return formatDateKey(d);
  }
  return typeof str === "string" ? str.slice(0, 10) : "";
}

// 문자열 날짜를 Date로 파싱 (로컬 자정 기준)
export function parseDateOnly(str: string): Date {
  const key = getLocalDateKey(str);
  const parts = key.split("-");
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}

// 두 날짜 사이의 일수 차이 계산
export function getDaysDiff(startStr: string, endStr: string): number {
  const start = parseDateOnly(startStr);
  const end = parseDateOnly(endStr);
  const diffTime = end.getTime() - start.getTime();
  return Math.round(diffTime / (1000 * 60 * 60 * 24));
}

// 문자열 날짜/ISO에서 브라우저 로컬 시간("HH:mm")을 안전하게 추출
export function getLocalTimeStr(dateInput: string | Date | undefined | null): string {
  if (!dateInput) return "";
  if (dateInput instanceof Date) {
    const hh = String(dateInput.getHours()).padStart(2, "0");
    const mm = String(dateInput.getMinutes()).padStart(2, "0");
    return `${hh}:${mm}`;
  }
  const str = String(dateInput).trim();
  const d = new Date(str);
  if (!isNaN(d.getTime())) {
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return `${hh}:${mm}`;
  }
  if (typeof str === "string" && str.includes("T")) {
    return str.slice(11, 16);
  }
  return "";
}

/**
 * 일정의 시간 정보 문자열을 안전하게 반환
 * - allDay === true -> { isAllDay: true, timeText: "종일" }
 * - allDay === false -> { isAllDay: false, timeText: "14:00" 또는 "14:00~15:30" }
 */
export function getEventTimeDisplay(
  evt?: { startDate?: string; endDate?: string; allDay?: boolean } | null,
  includeRange: boolean = false
): { isAllDay: boolean; timeText: string } {
  if (!evt || evt.allDay) {
    return { isAllDay: true, timeText: "종일" };
  }

  const startTime = getLocalTimeStr(evt.startDate);
  const endTime = getLocalTimeStr(evt.endDate);

  if (!startTime) {
    return { isAllDay: true, timeText: "종일" };
  }

  if (includeRange && endTime && endTime !== startTime) {
    return { isAllDay: false, timeText: `${startTime}~${endTime}` };
  }

  return { isAllDay: false, timeText: startTime };
}

// 표준: 일요일 시작 인덱스 (0: 일, 1: 월, 2: 화, 3: 수, 4: 목, 5: 금, 6: 토)
export function getSundayBasedDayOfWeek(date: Date): number {
  return date.getDay();
}

export function getMondayBasedDayOfWeek(date: Date): number {
  const d = date.getDay();
  return d === 0 ? 6 : d - 1;
}

// 종일 일정 우선 정렬 (같은 종일 여부면 시작 시각 오름차순)
export function compareEventsAllDayFirst(a: CalendarEvent, b: CalendarEvent): number {
  const aAllDay = Boolean(a.allDay);
  const bAllDay = Boolean(b.allDay);
  if (aAllDay !== bAllDay) return aAllDay ? -1 : 1;
  return new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
}
