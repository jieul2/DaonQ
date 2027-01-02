import {
  CALDAV_BASE_URL,
  CALDAV_TIMEOUT_MS,
  MAX_REMOTE_EVENTS,
  type CalDavAuth,
  type CalDavCalendar,
  type CalDavEventRecord,
  ICloudReconnectRequiredError,
} from "./types";

export function unescapeXml(str: string): string {
  return str
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#([0-9]+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'")
    .replaceAll("&amp;", "&");
}

function normalizeUrl(href: string, baseOrigin: string): string {
  const clean = unescapeXml(href.trim());
  if (/^https?:\/\//i.test(clean)) return clean;
  return new URL(clean, baseOrigin).toString();
}

function extractOrigin(urlStr: string): string {
  try {
    return new URL(urlStr).origin;
  } catch {
    return new URL(CALDAV_BASE_URL).origin;
  }
}

export function normalizeAppleColor(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  const match = trimmed.match(/^#?([0-9a-fA-F]{6})([0-9a-fA-F]{2})?$/);
  if (!match) return undefined;
  return `#${match[1].toLowerCase()}`;
}

function getTagInner(xml: string, localName: string): string | null {
  const re = new RegExp(
    `<(?:[a-zA-Z0-9_-]+:)?${localName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/(?:[a-zA-Z0-9_-]+:)?${localName}>`,
    "i",
  );
  const m = xml.match(re);
  return m ? m[1] : null;
}

function extractHref(xml: string): string | null {
  const inner = getTagInner(xml, "href");
  return inner ? unescapeXml(inner.trim()) : null;
}

export function splitResponses(xml: string): string[] {
  const re = /<(?:[a-zA-Z0-9_-]+:)?response(?:\s[^>]*)?>([\s\S]*?)<\/(?:[a-zA-Z0-9_-]+:)?response>/gi;
  const out: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = re.exec(xml)) !== null) {
    out.push(match[1]);
  }
  return out;
}

export function parseCalendarsXml(xml: string, baseOrigin: string): CalDavCalendar[] {
  const responses = splitResponses(xml);
  const calendars: CalDavCalendar[] = [];

  for (const resp of responses) {
    const href = extractHref(resp);
    if (!href) continue;

    const resourceType = getTagInner(resp, "resourcetype") || "";
    const isCalendar = /<(?:[a-zA-Z0-9_-]+:)?calendar(?:\s[^>]*)?\/?>/i.test(resourceType);
    if (!isCalendar) continue;

    // Exclude VTODO-only / inbox / outbox / notification collections
    const compSet = getTagInner(resp, "supported-calendar-component-set") || "";
    if (compSet && !/name\s*=\s*["']VEVENT["']/i.test(compSet)) continue;
    if (/\/(inbox|outbox|notification|calendars\/?)\/?$/i.test(href) && !compSet) continue;

    const absUrl = normalizeUrl(href, baseOrigin);
    const displayNameRaw = getTagInner(resp, "displayname");
    const lastSeg = decodeURIComponent(
      absUrl.replace(/\/+$/, "").split("/").pop() || "캘린더",
    );
    const displayName = displayNameRaw ? unescapeXml(displayNameRaw.trim()) || lastSeg : lastSeg;
    const ctagRaw = getTagInner(resp, "getctag");
    const colorRaw = getTagInner(resp, "calendar-color");
    const privSet = getTagInner(resp, "current-user-privilege-set");
    const hasWrite = privSet
      ? /<(?:[a-zA-Z0-9_-]+:)?(?:write|write-content|bind|all)(?:\s[^>]*)?\/?>/i.test(privSet)
      : true;

    calendars.push({
      url: absUrl.endsWith("/") ? absUrl : `${absUrl}/`,
      displayName,
      ctag: ctagRaw ? unescapeXml(ctagRaw.trim()) : undefined,
      color: normalizeAppleColor(colorRaw ? unescapeXml(colorRaw) : undefined),
      readOnly: privSet ? !hasWrite : false,
    });
  }

  return calendars;
}

export function parseReportEventsXml(xml: string, baseOrigin: string): CalDavEventRecord[] {
  const responses = splitResponses(xml);
  const records: CalDavEventRecord[] = [];

  for (const resp of responses) {
    const href = extractHref(resp);
    const calDataRaw = getTagInner(resp, "calendar-data");
    if (!href || !calDataRaw) continue;

    const etagRaw = getTagInner(resp, "getetag");
    records.push({
      href,
      url: normalizeUrl(href, baseOrigin),
      etag: etagRaw ? unescapeXml(etagRaw.trim()) : null,
      calendarData: unescapeXml(calDataRaw),
    });

    if (records.length >= MAX_REMOTE_EVENTS) {
      console.warn(
        `iCloud CalDAV REPORT truncated at ${MAX_REMOTE_EVENTS} events`,
      );
      break;
    }
  }

  return records;
}

function buildAuthHeader(auth: CalDavAuth): string {
  const encoded = Buffer.from(`${auth.appleId}:${auth.appPassword}`, "utf8").toString("base64");
  return `Basic ${encoded}`;
}

const ALLOWED_ICLOUD_HOST_SUFFIX = ".icloud.com";
const ALLOWED_ICLOUD_EXACT_HOST = "caldav.icloud.com";

export function isAllowedICloudUrl(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol !== "https:") return false;
    if (parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase();
    return host === ALLOWED_ICLOUD_EXACT_HOST || host.endsWith(ALLOWED_ICLOUD_HOST_SUFFIX);
  } catch {
    return false;
  }
}

export function assertValidICloudUrl(urlStr: string): string {
  if (!isAllowedICloudUrl(urlStr)) {
    throw new Error("허용되지 않은 iCloud CalDAV URL입니다.");
  }
  return urlStr;
}

async function caldavRequest(
  auth: CalDavAuth,
  url: string,
  options: {
    method: string;
    headers?: Record<string, string>;
    body?: string;
  },
): Promise<{ res: Response; finalUrl: string }> {
  let currentUrl = assertValidICloudUrl(url);
  const maxRedirects = 4;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    assertValidICloudUrl(currentUrl);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), CALDAV_TIMEOUT_MS);
    try {
      const res = await fetch(currentUrl, {
        method: options.method,
        headers: {
          Authorization: buildAuthHeader(auth),
          ...(options.headers || {}),
        },
        body: options.body,
        redirect: "manual",
        signal: controller.signal,
      });

      if (res.status === 401) {
        throw new ICloudReconnectRequiredError(
          "Apple ID 또는 앱 전용 암호가 올바르지 않습니다.",
        );
      }

      if (
        (res.status === 301 ||
          res.status === 302 ||
          res.status === 303 ||
          res.status === 307 ||
          res.status === 308 ||
          res.status === 421) &&
        hop < maxRedirects
      ) {
        const location = res.headers.get("location");
        if (location) {
          currentUrl = assertValidICloudUrl(
            normalizeUrl(location, extractOrigin(currentUrl)),
          );
          continue;
        }
      }

      return { res, finalUrl: res.url || currentUrl };
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error("iCloud CalDAV 리다이렉트 횟수를 초과했습니다.");
}

function formatUtcRange(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  const ss = String(d.getUTCSeconds()).padStart(2, "0");
  return `${y}${m}${day}T${hh}${mm}${ss}Z`;
}

export async function getPrincipalUrl(
  auth: CalDavAuth,
): Promise<{ principalUrl: string; baseOrigin: string }> {
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<d:propfind xmlns:d="DAV:">
  <d:prop><d:current-user-principal/></d:prop>
</d:propfind>`;

  const { res, finalUrl } = await caldavRequest(auth, CALDAV_BASE_URL, {
    method: "PROPFIND",
    headers: {
      Depth: "0",
      "Content-Type": "application/xml; charset=utf-8",
    },
    body,
  });

  if (!res.ok && res.status !== 207) {
    throw new Error(`iCloud CalDAV principal 조회 실패 (HTTP ${res.status})`);
  }

  const xml = await res.text();
  const baseOrigin = extractOrigin(finalUrl);
  const principalBlock = getTagInner(xml, "current-user-principal") || xml;
  const href = extractHref(principalBlock);
  if (!href) {
    throw new Error("iCloud CalDAV principal 경로를 찾지 못했습니다.");
  }

  return { principalUrl: normalizeUrl(href, baseOrigin), baseOrigin };
}

export async function getCalendarHomeUrl(
  auth: CalDavAuth,
  principalUrl: string,
  baseOrigin: string,
): Promise<string> {
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<d:propfind xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav">
  <d:prop><c:calendar-home-set/></d:prop>
</d:propfind>`;

  const { res, finalUrl } = await caldavRequest(auth, principalUrl, {
    method: "PROPFIND",
    headers: {
      Depth: "0",
      "Content-Type": "application/xml; charset=utf-8",
    },
    body,
  });

  if (!res.ok && res.status !== 207) {
    throw new Error(`iCloud calendar-home 조회 실패 (HTTP ${res.status})`);
  }

  const xml = await res.text();
  const origin = extractOrigin(finalUrl || baseOrigin);
  const homeBlock = getTagInner(xml, "calendar-home-set") || xml;
  const href = extractHref(homeBlock);
  if (!href) {
    throw new Error("iCloud calendar-home 경로를 찾지 못했습니다.");
  }

  return normalizeUrl(href, origin);
}

export async function listICloudCalendars(auth: CalDavAuth): Promise<CalDavCalendar[]> {
  const { principalUrl, baseOrigin } = await getPrincipalUrl(auth);
  const homeUrl = await getCalendarHomeUrl(auth, principalUrl, baseOrigin);

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<d:propfind xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav" xmlns:cs="http://calendarserver.org/ns/" xmlns:x="http://apple.com/ns/ical/">
  <d:prop>
    <d:resourcetype/>
    <d:displayname/>
    <c:supported-calendar-component-set/>
    <d:current-user-privilege-set/>
    <cs:getctag/>
    <x:calendar-color/>
  </d:prop>
</d:propfind>`;

  const { res, finalUrl } = await caldavRequest(auth, homeUrl, {
    method: "PROPFIND",
    headers: {
      Depth: "1",
      "Content-Type": "application/xml; charset=utf-8",
    },
    body,
  });

  if (!res.ok && res.status !== 207) {
    throw new Error(`iCloud 캘린더 목록 조회 실패 (HTTP ${res.status})`);
  }

  const xml = await res.text();
  return parseCalendarsXml(xml, extractOrigin(finalUrl || homeUrl));
}

export async function queryEvents(
  auth: CalDavAuth,
  calendarUrl: string,
  timeMin: Date,
  timeMax: Date,
): Promise<CalDavEventRecord[]> {
  const body = `<?xml version="1.0" encoding="utf-8"?>
<c:calendar-query xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav">
  <d:prop>
    <d:getetag/>
    <c:calendar-data/>
  </d:prop>
  <c:filter>
    <c:comp-filter name="VCALENDAR">
      <c:comp-filter name="VEVENT">
        <c:time-range start="${formatUtcRange(timeMin)}" end="${formatUtcRange(timeMax)}"/>
      </c:comp-filter>
    </c:comp-filter>
  </c:filter>
</c:calendar-query>`;

  const { res, finalUrl } = await caldavRequest(auth, calendarUrl, {
    method: "REPORT",
    headers: {
      Depth: "1",
      "Content-Type": "application/xml; charset=utf-8",
    },
    body,
  });

  if (!res.ok && res.status !== 207) {
    throw new Error(`iCloud 일정 조회 실패 (HTTP ${res.status})`);
  }

  const xml = await res.text();
  return parseReportEventsXml(xml, extractOrigin(finalUrl || calendarUrl));
}

export async function getEventEtagAndData(
  auth: CalDavAuth,
  eventUrl: string,
): Promise<{ etag: string | null; calendarData: string | null } | null> {
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<d:propfind xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav">
  <d:prop><d:getetag/><c:calendar-data/></d:prop>
</d:propfind>`;

  const { res } = await caldavRequest(auth, eventUrl, {
    method: "PROPFIND",
    headers: {
      Depth: "0",
      "Content-Type": "application/xml; charset=utf-8",
    },
    body,
  });

  if (res.status === 404 || res.status === 410) return null;
  if (!res.ok && res.status !== 207) {
    throw new Error(`iCloud ETag 조회 실패 (HTTP ${res.status})`);
  }

  const xml = await res.text();
  const etagRaw = getTagInner(xml, "getetag");
  const calDataRaw = getTagInner(xml, "calendar-data");
  return {
    etag: etagRaw ? unescapeXml(etagRaw.trim()) : res.headers.get("etag"),
    calendarData: calDataRaw ? unescapeXml(calDataRaw) : null,
  };
}

export async function putEvent(
  auth: CalDavAuth,
  eventUrl: string,
  icsBody: string,
  options: { ifNoneMatch?: boolean; ifMatch?: string | null },
): Promise<{ status: number; etag: string | null; errorDetail?: string }> {
  const headers: Record<string, string> = {
    "Content-Type": "text/calendar; charset=utf-8",
  };
  if (options.ifNoneMatch) {
    headers["If-None-Match"] = "*";
  } else if (options.ifMatch) {
    headers["If-Match"] = options.ifMatch;
  }

  const { res } = await caldavRequest(auth, eventUrl, {
    method: "PUT",
    headers,
    body: icsBody,
  });

  const etag = res.headers.get("etag");
  let errorDetail: string | undefined;
  if (!res.ok) {
    const parts: string[] = [];
    if (res.statusText) parts.push(res.statusText);
    const ct = res.headers.get("content-type");
    if (ct) parts.push(`ct=${ct}`);
    const allow = res.headers.get("allow");
    if (allow) parts.push(`allow=${allow}`);
    const dav = res.headers.get("dav");
    if (dav) parts.push(`dav=${dav}`);
    try {
      const raw = await res.text();
      const cleaned = raw.replace(/\s+/g, " ").trim();
      if (cleaned) parts.push(cleaned.slice(0, 220));
    } catch {
      // ignore body read error
    }
    if (parts.length > 0) errorDetail = parts.join(" | ");
  }
  return { status: res.status, etag, errorDetail };
}

export async function deleteEventResource(
  auth: CalDavAuth,
  eventUrl: string,
  etag?: string | null,
): Promise<void> {
  const headers: Record<string, string> = {};
  if (etag) headers["If-Match"] = etag;

  const { res } = await caldavRequest(auth, eventUrl, {
    method: "DELETE",
    headers,
  });

  if (res.status === 404 || res.status === 410 || res.ok) return;

  if (res.status === 412) {
    const latest = await getEventEtagAndData(auth, eventUrl);
    if (!latest) return;
    const retryHeaders: Record<string, string> = {};
    if (latest.etag) retryHeaders["If-Match"] = latest.etag;
    const { res: retryRes } = await caldavRequest(auth, eventUrl, {
      method: "DELETE",
      headers: retryHeaders,
    });
    if (retryRes.status === 404 || retryRes.status === 410 || retryRes.ok) return;
    throw new Error(`iCloud 일정 삭제 재시도 실패 (HTTP ${retryRes.status})`);
  }

  throw new Error(`iCloud 일정 삭제 실패 (HTTP ${res.status})`);
}
