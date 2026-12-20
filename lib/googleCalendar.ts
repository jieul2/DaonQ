import crypto from "crypto";
import { User } from "@/lib/auth";
import CalendarEvent from "@/models/CalendarEvent";
import type { GoogleCalendarListItem } from "@/components/calendar/calendarTypes";

export interface PushableCalendarEvent {
  title: string;
  description?: string;
  startDate: Date | string;
  endDate: Date | string;
  allDay: boolean;
  color?: string;
  category?: string;
  syncToGoogle?: boolean;
  googleCalendarId?: string | null;
  googleEventId?: string | null;
  googleEventType?: string | null;
}

const READ_ONLY_GOOGLE_EVENT_TYPES = new Set([
  "birthday",
  "fromGmail",
  "focusTime",
  "outOfOffice",
  "workingLocation",
]);

export function isEditableGoogleEventType(eventType?: string | null): boolean {
  if (!eventType || eventType === "default") return true;
  return !READ_ONLY_GOOGLE_EVENT_TYPES.has(eventType);
}

export function getGoogleEventTypeLabel(eventType?: string | null): string | null {
  switch (eventType) {
    case "birthday":
      return "생일";
    case "fromGmail":
      return "Gmail 일정";
    case "focusTime":
      return "집중 시간";
    case "outOfOffice":
      return "부재중";
    case "workingLocation":
      return "근무 위치";
    default:
      return null;
  }
}

const GOOGLE_OAUTH_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_OAUTH_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v2/userinfo";
const GOOGLE_CALENDAR_API_BASE = "https://www.googleapis.com/calendar/v3";

const GOOGLE_CALENDAR_SCOPES = [
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/calendar.readonly",
  "https://www.googleapis.com/auth/userinfo.email",
].join(" ");

export class GoogleReconnectRequiredError extends Error {
  constructor(message = "Google 캘린더 인증이 만료되었습니다. 다시 연결해 주세요.") {
    super(message);
    this.name = "GoogleReconnectRequiredError";
  }
}

interface GoogleOAuthStatePayload {
  email: string;
  returnTo: string;
  exp: number;
}

interface GoogleEventApiShape {
  id: string;
  status?: string;
  eventType?: string;
  summary?: string;
  description?: string;
  htmlLink?: string;
  etag?: string;
  updated?: string;
  colorId?: string;
  start?: {
    date?: string;
    dateTime?: string;
    timeZone?: string;
  };
  end?: {
    date?: string;
    dateTime?: string;
    timeZone?: string;
  };
}

function getStateSecret(): string {
  const secret = process.env.NEXTAUTH_SECRET || process.env.GOOGLE_CLIENT_SECRET;
  if (!secret) {
    throw new Error("OAuth state secret is not configured.");
  }
  return secret;
}

export function getGoogleOAuthCredentials() {
  const clientId = process.env.GOOGLE_CLIENT_ID || "";
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET || "";
  return { clientId, clientSecret };
}

export function buildGoogleCalendarRedirectUri(origin: string): string {
  return `${origin.replace(/\/$/, "")}/api/calendar/google/callback`;
}

export function createGoogleOAuthState(email: string, returnTo = "/calendar"): string {
  const payload: GoogleOAuthStatePayload = {
    email,
    returnTo: returnTo.startsWith("/") ? returnTo : "/calendar",
    exp: Date.now() + 10 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getStateSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyGoogleOAuthState(state: string): GoogleOAuthStatePayload | null {
  const parts = state.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getStateSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as GoogleOAuthStatePayload;
    if (!parsed?.email || typeof parsed.exp !== "number" || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function buildGoogleCalendarAuthUrl(params: {
  origin: string;
  email: string;
  returnTo?: string;
}): string {
  const { clientId } = getGoogleOAuthCredentials();
  const redirectUri = buildGoogleCalendarRedirectUri(params.origin);
  const state = createGoogleOAuthState(params.email, params.returnTo || "/calendar");

  const search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: GOOGLE_CALENDAR_SCOPES,
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    login_hint: params.email,
    state,
  });

  return `${GOOGLE_OAUTH_AUTH_URL}?${search.toString()}`;
}

export async function exchangeGoogleCodeForTokens(code: string, redirectUri: string) {
  const { clientId, clientSecret } = getGoogleOAuthCredentials();
  const res = await fetch(GOOGLE_OAUTH_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });

  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || data.error || "Google 토큰 발급에 실패했습니다.");
  }

  return data as {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
    scope?: string;
  };
}

export async function fetchGoogleUserEmail(accessToken: string): Promise<string | undefined> {
  try {
    const res = await fetch(GOOGLE_USERINFO_URL, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return undefined;
    const data = (await res.json()) as { email?: string };
    return data.email;
  } catch {
    return undefined;
  }
}

async function refreshGoogleAccessToken(userDoc: InstanceType<typeof User>): Promise<string> {
  const refreshToken = userDoc.googleCalendar?.refreshToken;
  if (!refreshToken) {
    userDoc.googleCalendar.connected = false;
    await userDoc.save();
    throw new GoogleReconnectRequiredError();
  }

  const { clientId, clientSecret } = getGoogleOAuthCredentials();
  const res = await fetch(GOOGLE_OAUTH_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      refresh_token: refreshToken,
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "refresh_token",
    }),
  });

  const data = await res.json();
  if (!res.ok || !data.access_token) {
    if (data.error === "invalid_grant") {
      userDoc.googleCalendar.connected = false;
      userDoc.googleCalendar.accessToken = undefined;
      userDoc.googleCalendar.refreshToken = undefined;
      await userDoc.save();
      throw new GoogleReconnectRequiredError();
    }
    throw new Error(data.error_description || data.error || "Google 액세스 토큰 갱신 실패");
  }

  const expiresIn = typeof data.expires_in === "number" ? data.expires_in : 3600;
  userDoc.googleCalendar.accessToken = data.access_token;
  userDoc.googleCalendar.tokenExpiresAt = new Date(Date.now() + expiresIn * 1000);
  if (data.refresh_token) {
    userDoc.googleCalendar.refreshToken = data.refresh_token;
  }
  await userDoc.save();

  return data.access_token as string;
}

export async function getGoogleCalendarSession(userEmail: string) {
  const userDoc = await User.findOne({ email: userEmail });
  if (!userDoc?.googleCalendar?.connected) {
    return null;
  }

  let accessToken: string | undefined = userDoc.googleCalendar.accessToken;
  const expiresAt = userDoc.googleCalendar.tokenExpiresAt
    ? new Date(userDoc.googleCalendar.tokenExpiresAt).getTime()
    : 0;

  if (!accessToken || Date.now() >= expiresAt - 60_000) {
    accessToken = await refreshGoogleAccessToken(userDoc);
  }

  return {
    userDoc,
    accessToken,
    calendarId: (userDoc.googleCalendar.calendarId as string) || "primary",
    autoSync: userDoc.googleCalendar.autoSync !== false,
  };
}

async function googleCalendarFetch(
  userEmail: string,
  path: string,
  init?: RequestInit,
): Promise<{ res: Response; calendarId: string; userDoc: InstanceType<typeof User> }> {
  const sessionInfo = await getGoogleCalendarSession(userEmail);
  if (!sessionInfo) {
    throw new GoogleReconnectRequiredError("Google 캘린더가 연결되어 있지 않습니다.");
  }

  const execute = (token: string) =>
    fetch(`${GOOGLE_CALENDAR_API_BASE}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers || {}),
        Authorization: `Bearer ${token}`,
      },
    });

  let res = await execute(sessionInfo.accessToken);
  if (res.status === 401) {
    const freshToken = await refreshGoogleAccessToken(sessionInfo.userDoc);
    res = await execute(freshToken);
  }

  return { res, calendarId: sessionInfo.calendarId, userDoc: sessionInfo.userDoc };
}

export async function listGoogleCalendars(userEmail: string): Promise<GoogleCalendarListItem[]> {
  const { res } = await googleCalendarFetch(userEmail, "/users/me/calendarList?minAccessRole=reader");
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || "Google 캘린더 목록 조회 실패");
  }
  const data = (await res.json()) as {
    items?: {
      id: string;
      summary: string;
      primary?: boolean;
      accessRole?: string;
      backgroundColor?: string;
    }[];
  };
  return (data.items || []).map((item) => ({
    id: item.id,
    summary: item.primary ? `${item.summary} (기본)` : item.summary,
    primary: Boolean(item.primary),
    accessRole: item.accessRole,
    backgroundColor: item.backgroundColor,
  }));
}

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

export function toGoogleEventPayload(evt: {
  title: string;
  description?: string;
  startDate: Date | string;
  endDate: Date | string;
  allDay: boolean;
  color?: string;
  category?: string;
}) {
  const base: Record<string, unknown> = {
    summary: evt.title || "제목 없는 일정",
    description: evt.description || "",
    colorId: mapLocalColorToGoogleColorId(evt.color, evt.category),
  };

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
    startDate,
    endDate,
    allDay: isAllDay,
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

export async function pushEventToGoogle(
  userEmail: string,
  eventDoc: PushableCalendarEvent,
  options?: { force?: boolean },
): Promise<{
  googleEventId: string;
  googleCalendarId: string;
  googleHtmlLink?: string;
  googleUpdatedAt?: Date;
} | null> {
  if (eventDoc.syncToGoogle === false) return null;
  if (!isEditableGoogleEventType(eventDoc.googleEventType)) return null;
  const sessionInfo = await getGoogleCalendarSession(userEmail);
  if (!sessionInfo || (!sessionInfo.autoSync && !options?.force)) return null;

  const targetCalId = eventDoc.googleCalendarId || sessionInfo.calendarId || "primary";
  const payload = toGoogleEventPayload(eventDoc);

  if (eventDoc.googleEventId) {
    const { res } = await googleCalendarFetch(
      userEmail,
      `/calendars/${encodeURIComponent(targetCalId)}/events/${encodeURIComponent(eventDoc.googleEventId)}`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      },
    );
    if (res.ok) {
      const updated = (await res.json()) as GoogleEventApiShape;
      return {
        googleEventId: updated.id,
        googleCalendarId: targetCalId,
        googleHtmlLink: updated.htmlLink,
        googleUpdatedAt: updated.updated ? new Date(updated.updated) : new Date(),
      };
    }
    if (res.status !== 404 && res.status !== 410) {
      const err = await res.json().catch(() => ({}));
      const msg = err?.error?.message || "Google 일정 업데이트 실패";
      const error = new Error(msg) as Error & { status?: number };
      error.status = res.status;
      throw error;
    }
  }

  const { res } = await googleCalendarFetch(
    userEmail,
    `/calendars/${encodeURIComponent(targetCalId)}/events`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const msg = err?.error?.message || "Google 일정 등록 실패";
    const error = new Error(msg) as Error & { status?: number };
    error.status = res.status;
    throw error;
  }
  const created = (await res.json()) as GoogleEventApiShape;
  return {
    googleEventId: created.id,
    googleCalendarId: targetCalId,
    googleHtmlLink: created.htmlLink,
    googleUpdatedAt: created.updated ? new Date(created.updated) : new Date(),
  };
}

export async function deleteEventFromGoogle(
  userEmail: string,
  googleEventId?: string | null,
  googleCalendarId?: string | null,
  googleEventType?: string | null,
): Promise<void> {
  if (!googleEventId) return;
  if (!isEditableGoogleEventType(googleEventType)) return;
  const sessionInfo = await getGoogleCalendarSession(userEmail);
  if (!sessionInfo) return;

  const targetCalId = googleCalendarId || sessionInfo.calendarId || "primary";
  const { res } = await googleCalendarFetch(
    userEmail,
    `/calendars/${encodeURIComponent(targetCalId)}/events/${encodeURIComponent(googleEventId)}`,
    { method: "DELETE" },
  );
  if (!res.ok && res.status !== 404 && res.status !== 410) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || "Google 일정 삭제 실패");
  }
}

async function isGoogleCalendarWritable(userEmail: string, calendarId: string): Promise<boolean> {
  try {
    const { res } = await googleCalendarFetch(
      userEmail,
      `/users/me/calendarList/${encodeURIComponent(calendarId)}`,
    );
    if (!res.ok) return true;
    const data = (await res.json()) as { accessRole?: string };
    if (!data.accessRole) return true;
    return data.accessRole === "owner" || data.accessRole === "writer";
  } catch {
    return true;
  }
}

export async function syncGoogleCalendarForUser(
  userEmail: string,
  options?: {
    calendarId?: string;
    pushLocalToGoogle?: boolean;
  },
) {
  const sessionInfo = await getGoogleCalendarSession(userEmail);
  if (!sessionInfo) {
    throw new GoogleReconnectRequiredError("Google 캘린더가 연결되어 있지 않습니다.");
  }

  const calendarId = options?.calendarId || sessionInfo.calendarId || "primary";
  const calendarWritable = await isGoogleCalendarWritable(userEmail, calendarId);
  const now = new Date();
  const timeMin = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000).toISOString();
  const timeMax = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000).toISOString();

  const allGoogleEvents: GoogleEventApiShape[] = [];
  let pageToken: string | undefined;

  for (let page = 0; page < 5; page++) {
    const params = new URLSearchParams({
      singleEvents: "true",
      orderBy: "startTime",
      timeMin,
      timeMax,
      maxResults: "250",
    });
    if (pageToken) params.set("pageToken", pageToken);

    const { res } = await googleCalendarFetch(
      userEmail,
      `/calendars/${encodeURIComponent(calendarId)}/events?${params.toString()}`,
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || "Google 캘린더 일정 조회 실패");
    }

    const data = (await res.json()) as {
      items?: GoogleEventApiShape[];
      nextPageToken?: string;
    };
    if (Array.isArray(data.items)) {
      allGoogleEvents.push(...data.items);
    }
    if (!data.nextPageToken) break;
    pageToken = data.nextPageToken;
  }

  let pulled = 0;
  let updated = 0;
  let deleted = 0;
  let pushed = 0;
  let skipped = 0;

  const activeGoogleIds = new Set<string>();

  for (const gEvt of allGoogleEvents) {
    if (!gEvt.id) continue;
    if (gEvt.status === "cancelled") {
      const removed = await CalendarEvent.deleteOne({
        authorEmail: userEmail,
        googleEventId: gEvt.id,
      });
      if (removed.deletedCount > 0) deleted += removed.deletedCount;
      continue;
    }

    if (!gEvt.start?.date && !gEvt.start?.dateTime) continue;
    activeGoogleIds.add(gEvt.id);

    const mapped = fromGoogleEvent(gEvt, calendarId);
    const isEditableEvent =
      calendarWritable && isEditableGoogleEventType(mapped.googleEventType);
    const syncTimestamp = mapped.googleUpdatedAt || new Date();

    const existing = await CalendarEvent.findOne({
      authorEmail: userEmail,
      googleEventId: gEvt.id,
    });

    if (!existing) {
      await CalendarEvent.create({
        ...mapped,
        authorEmail: userEmail,
        calendarType: "personal",
        source: "google",
        syncToGoogle: isEditableEvent,
        createdAt: new Date(),
        // updatedAt을 Google 원본 시각과 맞춰 다음 동기화 시 불필요한 역전파 방지
        updatedAt: syncTimestamp,
      });
      pulled += 1;
      continue;
    }

    const localUpdatedMs = existing.updatedAt ? new Date(existing.updatedAt).getTime() : 0;
    const prevGoogleUpdatedMs = existing.googleUpdatedAt
      ? new Date(existing.googleUpdatedAt).getTime()
      : 0;
    const googleUpdatedMs = syncTimestamp.getTime();

    const hasLocalEditSinceLastSync =
      prevGoogleUpdatedMs > 0
        ? localUpdatedMs > prevGoogleUpdatedMs + 2000
        : localUpdatedMs > googleUpdatedMs + 2000;

    let forceSaveRemote = false;

    // 편집 가능한 일반 일정이며 마지막 동기화 이후 로컬에서 실제 수정된 경우에만 Google로 역전파
    if (
      isEditableEvent &&
      existing.syncToGoogle !== false &&
      hasLocalEditSinceLastSync &&
      localUpdatedMs >= googleUpdatedMs
    ) {
      try {
        const resSync = await pushEventToGoogle(userEmail, existing, { force: true });
        if (resSync) {
          const syncedAt = resSync.googleUpdatedAt || new Date();
          existing.googleCalendarId = resSync.googleCalendarId;
          existing.googleEventType = mapped.googleEventType;
          existing.googleHtmlLink = resSync.googleHtmlLink || existing.googleHtmlLink;
          existing.googleUpdatedAt = syncedAt;
          existing.updatedAt = syncedAt;
          await existing.save();
          pushed += 1;
          continue;
        }
      } catch (err) {
        const status = (err as { status?: number })?.status;
        console.warn("Skipped pushing Google event during sync:", gEvt.id, err);
        skipped += 1;
        // 400/403(수정 불가 이벤트 타입·권한 제한 등)은 이후 재시도하지 않도록 동기화 대상에서 제외하고 원격 데이터로 복구
        if (status === 400 || status === 403) {
          existing.syncToGoogle = false;
          forceSaveRemote = true;
        }
      }
    }

    const needsRemoteSync =
      forceSaveRemote ||
      googleUpdatedMs !== prevGoogleUpdatedMs ||
      existing.googleEtag !== mapped.googleEtag ||
      existing.googleEventType !== mapped.googleEventType ||
      existing.googleCalendarId !== mapped.googleCalendarId ||
      (!isEditableEvent && existing.syncToGoogle !== false) ||
      existing.title !== mapped.title;

    if (!needsRemoteSync) {
      // 이전에 잘못 앞당겨진 updatedAt만 원격 시각으로 조용히 정규화
      if (localUpdatedMs > googleUpdatedMs + 2000 && !isEditableEvent) {
        existing.updatedAt = syncTimestamp;
        await existing.save();
      }
      continue;
    }

    existing.title = mapped.title;
    existing.description = mapped.description;
    existing.startDate = mapped.startDate;
    existing.endDate = mapped.endDate;
    existing.allDay = mapped.allDay;
    existing.color = mapped.color;
    existing.category = mapped.category;
    existing.googleCalendarId = mapped.googleCalendarId;
    existing.googleEventType = mapped.googleEventType;
    existing.googleHtmlLink = mapped.googleHtmlLink;
    existing.googleEtag = mapped.googleEtag;
    existing.googleUpdatedAt = syncTimestamp;
    existing.updatedAt = syncTimestamp;
    if (!isEditableEvent) {
      existing.syncToGoogle = false;
    }
    await existing.save();
    updated += 1;
  }

  // Google에서 삭제된 원격 일정 로컬 정리 (동기화 기간 내 google 소스 일정 대상)
  const staleGoogleEvents = await CalendarEvent.find({
    authorEmail: userEmail,
    source: "google",
    googleCalendarId: calendarId,
    startDate: { $gte: new Date(timeMin), $lte: new Date(timeMax) },
  });
  for (const localEvt of staleGoogleEvents) {
    if (localEvt.googleEventId && !activeGoogleIds.has(localEvt.googleEventId)) {
      await CalendarEvent.deleteOne({ _id: localEvt._id });
      deleted += 1;
    }
  }

  // 옵션: 기존 로컬 전용 일정을 Google Calendar로 내보내기 (쓰기 가능한 캘린더만)
  if (options?.pushLocalToGoogle && calendarWritable) {
    const localOnlyEvents = await CalendarEvent.find({
      authorEmail: userEmail,
      $or: [{ googleEventId: { $exists: false } }, { googleEventId: null }, { googleEventId: "" }],
      syncToGoogle: { $ne: false },
    }).limit(100);

    for (const localEvt of localOnlyEvents) {
      try {
        const synced = await pushEventToGoogle(userEmail, localEvt, { force: true });
        if (synced) {
          const syncedAt = synced.googleUpdatedAt || new Date();
          localEvt.googleEventId = synced.googleEventId;
          localEvt.googleCalendarId = synced.googleCalendarId;
          localEvt.googleEventType = localEvt.googleEventType || "default";
          localEvt.googleHtmlLink = synced.googleHtmlLink;
          localEvt.googleUpdatedAt = syncedAt;
          localEvt.updatedAt = syncedAt;
          await localEvt.save();
          pushed += 1;
        }
      } catch (err) {
        skipped += 1;
        console.warn("Failed pushing local event to Google Calendar:", err);
      }
    }
  }

  sessionInfo.userDoc.googleCalendar.calendarId = calendarId;
  sessionInfo.userDoc.googleCalendar.lastSyncedAt = new Date();
  await sessionInfo.userDoc.save();

  return {
    pulled,
    updated,
    deleted,
    pushed,
    skipped,
    calendarId,
    lastSyncedAt: sessionInfo.userDoc.googleCalendar.lastSyncedAt.toISOString(),
  };
}
