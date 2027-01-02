import type { ParsedVEvent } from "./types";

const CRLF = "\r\n";

export function formatDateYmdInKst(dateInput: Date | string): string {
  const d = new Date(dateInput);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

export function addDaysToYmd(ymd: string, delta: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + delta));
  const yy = utc.getUTCFullYear();
  const mm = String(utc.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(utc.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function compactYmd(ymd: string): string {
  return ymd.replaceAll("-", "");
}

function formatUtcIcsDateTime(dateInput: Date | string): string {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) {
    throw new Error("유효하지 않은 일정 날짜/시간입니다.");
  }
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  const ss = String(d.getUTCSeconds()).padStart(2, "0");
  return `${y}${m}${day}T${hh}${mm}${ss}Z`;
}

export function escapeIcsText(value: string): string {
  return value
    .replaceAll("\\", "\\\\")
    .replaceAll("\r\n", "\n")
    .replaceAll("\r", "\n")
    .replaceAll("\n", "\\n")
    .replaceAll(";", "\\;")
    .replaceAll(",", "\\,");
}

export function unescapeIcsText(value: string): string {
  let out = "";
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (ch === "\\" && i + 1 < value.length) {
      const next = value[i + 1];
      if (next === "n" || next === "N") {
        out += "\n";
      } else if (next === "\\") {
        out += "\\";
      } else if (next === ",") {
        out += ",";
      } else if (next === ";") {
        out += ";";
      } else {
        out += next;
      }
      i += 1;
    } else {
      out += ch;
    }
  }
  return out;
}

/** RFC 5545 line folding: max 75 UTF-8 octets per line */
export function foldIcsLine(line: string): string {
  const maxBytes = 75;
  if (Buffer.byteLength(line, "utf8") <= maxBytes) return line;

  const chunks: string[] = [];
  let current = "";
  let currentBytes = 0;

  for (const ch of line) {
    const chBytes = Buffer.byteLength(ch, "utf8");
    const limit = chunks.length === 0 ? maxBytes : maxBytes - 1;
    if (currentBytes + chBytes > limit && current.length > 0) {
      chunks.push(current);
      current = ch;
      currentBytes = chBytes;
    } else {
      current += ch;
      currentBytes += chBytes;
    }
  }
  if (current.length > 0) chunks.push(current);

  return chunks.join(`${CRLF} `);
}

export function unfoldIcsLines(icsText: string): string[] {
  const normalized = icsText.replaceAll("\r\n", "\n").replaceAll("\r", "\n");
  const rawLines = normalized.split("\n");
  const unfolded: string[] = [];

  for (const line of rawLines) {
    if ((line.startsWith(" ") || line.startsWith("\t")) && unfolded.length > 0) {
      unfolded[unfolded.length - 1] += line.slice(1);
    } else if (line.length > 0) {
      unfolded.push(line);
    }
  }

  return unfolded;
}

function mapRecurrenceToRrule(recurrence?: string): string | null {
  switch ((recurrence || "").toLowerCase()) {
    case "daily":
      return "FREQ=DAILY";
    case "weekly":
      return "FREQ=WEEKLY";
    case "monthly":
      return "FREQ=MONTHLY";
    default:
      return null;
  }
}

export function parseRruleToRecurrence(
  rrule?: string | null,
): "none" | "daily" | "weekly" | "monthly" {
  if (!rrule) return "none";
  const match = rrule.match(/(?:^|;)FREQ=([A-Z]+)/i);
  if (!match) return "none";
  const freq = match[1].toUpperCase();
  if (freq === "DAILY") return "daily";
  if (freq === "WEEKLY") return "weekly";
  if (freq === "MONTHLY") return "monthly";
  return "none";
}

export function buildVEventIcs(
  evt: {
    title: string;
    description?: string;
    location?: string;
    startDate: Date | string;
    endDate: Date | string;
    allDay: boolean;
    recurrence?: string;
  },
  meta: {
    uid: string;
    sequence?: number;
    dtStamp?: Date;
  },
): string {
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//DaonQ//iCloud Sync//KO",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${meta.uid}`,
    `DTSTAMP:${formatUtcIcsDateTime(meta.dtStamp || new Date())}`,
    `SEQUENCE:${Math.max(0, Math.floor(meta.sequence ?? 0))}`,
    `SUMMARY:${escapeIcsText(evt.title?.trim() || "제목 없는 일정")}`,
  ];

  if (evt.description?.trim()) {
    lines.push(`DESCRIPTION:${escapeIcsText(evt.description.trim())}`);
  }
  if (evt.location?.trim()) {
    lines.push(`LOCATION:${escapeIcsText(evt.location.trim())}`);
  }

  if (evt.allDay) {
    const startYmd = formatDateYmdInKst(evt.startDate);
    const endYmd = formatDateYmdInKst(evt.endDate);
    const safeEndYmd = endYmd < startYmd ? startYmd : endYmd;
    // RFC 5545 exclusive DTEND
    const exclusiveEnd = addDaysToYmd(safeEndYmd, 1);
    lines.push(`DTSTART;VALUE=DATE:${compactYmd(startYmd)}`);
    lines.push(`DTEND;VALUE=DATE:${compactYmd(exclusiveEnd)}`);
  } else {
    const startMs = new Date(evt.startDate).getTime();
    const rawEndMs = new Date(evt.endDate).getTime();
    const safeEndMs = rawEndMs <= startMs ? startMs + 60 * 60 * 1000 : rawEndMs;
    lines.push(`DTSTART:${formatUtcIcsDateTime(new Date(startMs))}`);
    lines.push(`DTEND:${formatUtcIcsDateTime(new Date(safeEndMs))}`);
  }

  const rrule = mapRecurrenceToRrule(evt.recurrence);
  if (rrule) {
    lines.push(`RRULE:${rrule}`);
  }

  lines.push("END:VEVENT", "END:VCALENDAR");
  return lines.map(foldIcsLine).join(CRLF) + CRLF;
}

function parseIcsDateValue(
  rawValue: string,
  params: Record<string, string>,
): { date: Date; isAllDay: boolean } | null {
  const val = rawValue.trim();
  const valueType = (params.VALUE || "").toUpperCase();

  if (valueType === "DATE" || /^\d{8}$/.test(val)) {
    if (!/^\d{8}$/.test(val)) return null;
    const ymd = `${val.slice(0, 4)}-${val.slice(4, 6)}-${val.slice(6, 8)}`;
    const d = new Date(`${ymd}T00:00:00+09:00`);
    return Number.isNaN(d.getTime()) ? null : { date: d, isAllDay: true };
  }

  const dtMatch = val.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z)?$/i);
  if (!dtMatch) {
    const fallback = new Date(val);
    return Number.isNaN(fallback.getTime()) ? null : { date: fallback, isAllDay: false };
  }

  const [, y, mo, da, hh, mm, ss, zFlag] = dtMatch;
  if (zFlag) {
    const d = new Date(`${y}-${mo}-${da}T${hh}:${mm}:${ss}Z`);
    return Number.isNaN(d.getTime()) ? null : { date: d, isAllDay: false };
  }

  const tzid = params.TZID || "";
  if (tzid && tzid.toUpperCase() !== "ASIA/SEOUL" && tzid.toUpperCase() !== "KST") {
    // Attempt Intl-safe offset resolution if possible, otherwise treat as KST safely
    try {
      const asUtc = new Date(Date.UTC(Number(y), Number(mo) - 1, Number(da), Number(hh), Number(mm), Number(ss)));
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: tzid,
        hour12: false,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }).formatToParts(asUtc);
      const get = (type: string) => Number(parts.find((p) => p.type === type)?.value || 0);
      const tzDateAsUtc = Date.UTC(
        get("year"),
        get("month") - 1,
        get("day"),
        get("hour") === 24 ? 0 : get("hour"),
        get("minute"),
        get("second"),
      );
      const offsetMs = tzDateAsUtc - asUtc.getTime();
      const resolved = new Date(asUtc.getTime() - offsetMs);
      if (!Number.isNaN(resolved.getTime())) {
        return { date: resolved, isAllDay: false };
      }
    } catch {
      // Fallback to KST below without crashing
    }
  }

  const kstDate = new Date(`${y}-${mo}-${da}T${hh}:${mm}:${ss}+09:00`);
  return Number.isNaN(kstDate.getTime()) ? null : { date: kstDate, isAllDay: false };
}

function parsePropertyLine(line: string): {
  name: string;
  params: Record<string, string>;
  value: string;
} | null {
  const colonIdx = line.indexOf(":");
  if (colonIdx === -1) return null;

  const left = line.slice(0, colonIdx);
  const value = line.slice(colonIdx + 1);
  const segments = left.split(";");
  const name = (segments[0] || "").trim().toUpperCase();
  if (!name) return null;

  const params: Record<string, string> = {};
  for (let i = 1; i < segments.length; i++) {
    const eqIdx = segments[i].indexOf("=");
    if (eqIdx === -1) continue;
    const pk = segments[i].slice(0, eqIdx).trim().toUpperCase();
    const pv = segments[i].slice(eqIdx + 1).trim().replace(/^"|"$/g, "");
    if (pk) params[pk] = pv;
  }

  return { name, params, value };
}

/**
 * Parse VEVENT components from an ICS string, selecting the master event (without RECURRENCE-ID).
 */
export function parseVEventIcs(icsText: string): ParsedVEvent | null {
  const lines = unfoldIcsLines(icsText);
  const blocks: Array<Array<{ name: string; params: Record<string, string>; value: string }>> = [];
  let current: Array<{ name: string; params: Record<string, string>; value: string }> | null = null;

  for (const line of lines) {
    const upper = line.trim().toUpperCase();
    if (upper === "BEGIN:VEVENT") {
      current = [];
      continue;
    }
    if (upper === "END:VEVENT") {
      if (current) blocks.push(current);
      current = null;
      continue;
    }
    if (!current) continue;
    const prop = parsePropertyLine(line);
    if (prop) current.push(prop);
  }

  if (blocks.length === 0) return null;

  // Prefer master VEVENT (no RECURRENCE-ID). Skip override-only components if no master exists.
  const master = blocks.find((props) => !props.some((p) => p.name === "RECURRENCE-ID"));
  if (!master) return null;

  const findProp = (name: string) => master.find((p) => p.name === name);
  const uid = findProp("UID")?.value.trim();
  if (!uid) return null;

  const status = (findProp("STATUS")?.value || "").trim().toUpperCase();
  const dtStartProp = findProp("DTSTART");
  const dtEndProp = findProp("DTEND");
  const lastModProp = findProp("LAST-MODIFIED") || findProp("DTSTAMP");
  const seqRaw = findProp("SEQUENCE")?.value;

  const parsedStart = dtStartProp
    ? parseIcsDateValue(dtStartProp.value, dtStartProp.params)
    : null;
  if (!parsedStart && status !== "CANCELLED") return null;

  const isAllDay = parsedStart?.isAllDay ?? false;
  const startDate = parsedStart?.date ?? new Date();
  let endDate: Date;

  if (isAllDay) {
    const startYmd = formatDateYmdInKst(startDate);
    if (dtEndProp) {
      const parsedEnd = parseIcsDateValue(dtEndProp.value, dtEndProp.params);
      if (parsedEnd) {
        const endExclusiveYmd = formatDateYmdInKst(parsedEnd.date);
        const inclusiveEndYmd = addDaysToYmd(endExclusiveYmd, -1);
        const safeEndYmd = inclusiveEndYmd < startYmd ? startYmd : inclusiveEndYmd;
        endDate = new Date(`${safeEndYmd}T23:59:59+09:00`);
      } else {
        endDate = new Date(`${startYmd}T23:59:59+09:00`);
      }
    } else {
      endDate = new Date(`${startYmd}T23:59:59+09:00`);
    }
  } else {
    const parsedEnd = dtEndProp
      ? parseIcsDateValue(dtEndProp.value, dtEndProp.params)
      : null;
    if (parsedEnd && parsedEnd.date.getTime() > startDate.getTime()) {
      endDate = parsedEnd.date;
    } else {
      endDate = new Date(startDate.getTime() + 60 * 60 * 1000);
    }
  }

  const parsedLastMod = lastModProp
    ? parseIcsDateValue(lastModProp.value, lastModProp.params)?.date ?? null
    : null;

  return {
    uid,
    summary: unescapeIcsText(findProp("SUMMARY")?.value || "").trim() || "(제목 없음)",
    description: unescapeIcsText(findProp("DESCRIPTION")?.value || ""),
    location: unescapeIcsText(findProp("LOCATION")?.value || ""),
    startDate,
    endDate,
    allDay: isAllDay,
    recurrence: parseRruleToRecurrence(findProp("RRULE")?.value),
    sequence: seqRaw ? Math.max(0, Number.parseInt(seqRaw, 10) || 0) : 0,
    lastModified: parsedLastMod,
    cancelled: status === "CANCELLED",
  };
}
