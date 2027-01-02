import type { ParsedVEvent } from "./types";

function normalizeRecurrence(val?: string | null): "none" | "daily" | "weekly" | "monthly" {
  switch ((val || "").toLowerCase()) {
    case "daily":
      return "daily";
    case "weekly":
      return "weekly";
    case "monthly":
      return "monthly";
    default:
      return "none";
  }
}

export function fromICloudEvent(
  parsed: ParsedVEvent,
  meta: {
    url: string;
    calendarUrl: string;
    calendarName: string;
    calendarColor?: string;
    etag: string | null;
  },
) {
  const remoteUpdatedAt = parsed.lastModified || new Date();
  return {
    title: parsed.summary || "(제목 없음)",
    description: parsed.description || "",
    location: parsed.location || "",
    startDate: parsed.startDate,
    endDate: parsed.endDate,
    allDay: parsed.allDay,
    recurrence: parsed.recurrence || "none",
    category: `icloud:${meta.calendarUrl}`,
    color: meta.calendarColor || "#4f46e5",
    icloudUid: parsed.uid,
    icloudUrl: meta.url,
    icloudCalendarUrl: meta.calendarUrl,
    icloudCalendarName: meta.calendarName,
    icloudEtag: meta.etag ?? undefined,
    icloudUpdatedAt: remoteUpdatedAt,
    icloudSequence: parsed.sequence ?? 0,
  };
}

export function areEventsContentEqual(
  local: {
    title?: string;
    description?: string;
    location?: string;
    startDate?: Date | string;
    endDate?: Date | string;
    allDay?: boolean;
    recurrence?: string;
  },
  remote: ParsedVEvent,
): boolean {
  const localTitle = (local.title || "").trim() || "(제목 없음)";
  const remoteTitle = (remote.summary || "").trim() || "(제목 없음)";
  if (localTitle !== remoteTitle) return false;
  if ((local.description || "").trim() !== (remote.description || "").trim()) return false;
  if ((local.location || "").trim() !== (remote.location || "").trim()) return false;
  if (Boolean(local.allDay) !== Boolean(remote.allDay)) return false;
  if (normalizeRecurrence(local.recurrence) !== normalizeRecurrence(remote.recurrence)) return false;

  const ls = local.startDate ? new Date(local.startDate).getTime() : 0;
  const le = local.endDate ? new Date(local.endDate).getTime() : 0;
  const rs = remote.startDate.getTime();
  const re = remote.endDate.getTime();

  // Allow 1-second tolerance for ICS rounding
  if (Math.abs(ls - rs) > 1000) return false;
  if (Math.abs(le - re) > 1000) return false;

  return true;
}
