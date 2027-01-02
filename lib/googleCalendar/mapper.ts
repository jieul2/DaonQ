import type { GoogleEventApiShape } from "./types";

function formatDateYmdInKst(dateInput: Date | string): string {
  const d = new Date(dateInput);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

function addDaysToYmd(ymd: string, delta: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + delta));
  const yy = utc.getUTCFullYear();
  const mm = String(utc.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(utc.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function mapLocalColorToGoogleColorId(colorHex?: string, category?: string): string {
  const hex = (colorHex || "").toLowerCase();
  if (hex === "#d97706" || category === "work") return "6";
  if (hex === "#0284c7" || hex === "#3b82f6" || category === "meeting") return "9";
  if (hex === "#10b981" || category === "personal") return "10";
  if (hex === "#f43f5e" || category === "reminder") return "11";
  if (hex === "#8b5cf6" || category === "project") return "3";
  return "9";
}

function mapGoogleColorIdToLocal(colorId?: string): { category: string; color: string } {
  switch (colorId) {
    case "5":
    case "6":
      return { category: "work", color: "#d97706" };
    case "2":
    case "10":
      return { category: "personal", color: "#10b981" };
    case "4":
    case "11":
      return { category: "reminder", color: "#f43f5e" };
    case "3":
      return { category: "project", color: "#8b5cf6" };
    case "1":
    case "7":
    case "8":
    case "9":
    default:
      return { category: "meeting", color: "#0284c7" };
  }
}

function mapRecurrenceToGoogle(recurrence?: string): string[] | undefined {
  switch ((recurrence || "").toLowerCase()) {
    case "daily":
      return ["RRULE:FREQ=DAILY"];
    case "weekly":
      return ["RRULE:FREQ=WEEKLY"];
    case "monthly":
      return ["RRULE:FREQ=MONTHLY"];
    default:
      return undefined;
  }
}

function parseGoogleRecurrence(recurrence?: string[]): "none" | "daily" | "weekly" | "monthly" {
  const first = Array.isArray(recurrence) ? recurrence[0] : "";
  if (!first) return "none";
  const match = first.match(/FREQ=([A-Z]+)/i);
  if (!match) return "none";
  const freq = match[1].toUpperCase();
  if (freq === "DAILY") return "daily";
  if (freq === "WEEKLY") return "weekly";
  if (freq === "MONTHLY") return "monthly";
  return "none";
}

export function toGoogleEventPayload(evt: {
  title: string;
  description?: string;
  location?: string;
  startDate: Date | string;
  endDate: Date | string;
  allDay: boolean;
  recurrence?: string;
  color?: string;
  category?: string;
}) {
  const base: Record<string, unknown> = {
    summary: evt.title || "제목 없는 일정",
    description: evt.description || "",
    colorId: mapLocalColorToGoogleColorId(evt.color, evt.category),
  };
  if (evt.location !== undefined) {
    base.location = evt.location;
  }
  const googleRecurrence = mapRecurrenceToGoogle(evt.recurrence);
  if (googleRecurrence) {
    base.recurrence = googleRecurrence;
  }

  if (evt.allDay) {
    const startYmd = formatDateYmdInKst(evt.startDate);
    const endYmd = formatDateYmdInKst(evt.endDate);
    const safeEndYmd = endYmd < startYmd ? startYmd : endYmd;
    // Google Calendar all-day end.date is exclusive
    base.start = { date: startYmd };
    base.end = { date: addDaysToYmd(safeEndYmd, 1) };
  } else {
    const startIso = new Date(evt.startDate).toISOString();
    const rawEnd = new Date(evt.endDate);
    const startMs = new Date(evt.startDate).getTime();
    const endIso =
      rawEnd.getTime() <= startMs
        ? new Date(startMs + 60 * 60 * 1000).toISOString()
        : rawEnd.toISOString();
    base.start = { dateTime: startIso, timeZone: "Asia/Seoul" };
    base.end = { dateTime: endIso, timeZone: "Asia/Seoul" };
  }

  return base;
}

export function fromGoogleEvent(gEvt: GoogleEventApiShape, calendarId: string) {
  const isAllDay = Boolean(gEvt.start?.date && !gEvt.start?.dateTime);
  let startDate: Date;
  let endDate: Date;

  if (isAllDay && gEvt.start?.date) {
    const startYmd = gEvt.start.date;
    const rawEndYmd = gEvt.end?.date || addDaysToYmd(startYmd, 1);
    const inclusiveEnd = addDaysToYmd(rawEndYmd, -1);
    const safeEndYmd = inclusiveEnd < startYmd ? startYmd : inclusiveEnd;
    startDate = new Date(`${startYmd}T00:00:00+09:00`);
    endDate = new Date(`${safeEndYmd}T23:59:59+09:00`);
  } else {
    startDate = new Date(gEvt.start?.dateTime || Date.now());
    endDate = new Date(gEvt.end?.dateTime || gEvt.start?.dateTime || Date.now());
  }

  const mappedColor = mapGoogleColorIdToLocal(gEvt.colorId);
  const eventType = gEvt.eventType || "default";

  return {
    title: gEvt.summary?.trim() || "(제목 없음)",
    description: gEvt.description || "",
    location: gEvt.location || "",
    startDate,
    endDate,
    allDay: isAllDay,
    recurrence: parseGoogleRecurrence(gEvt.recurrence),
    category: mappedColor.category,
    color: mappedColor.color,
    googleEventId: gEvt.id,
    googleCalendarId: calendarId,
    googleEventType: eventType,
    googleHtmlLink: gEvt.htmlLink || undefined,
    googleEtag: gEvt.etag || undefined,
    googleUpdatedAt: gEvt.updated ? new Date(gEvt.updated) : new Date(),
  };
}
