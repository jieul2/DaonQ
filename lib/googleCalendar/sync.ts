import CalendarEvent from "@/models/CalendarEvent";
import type { GoogleCalendarListItem } from "@/components/calendar/calendarTypes";
import {
  GoogleReconnectRequiredError,
  isEditableGoogleEventType,
  type GoogleEventApiShape,
  type PushableCalendarEvent,
} from "./types";
import { getGoogleCalendarSession, googleCalendarFetch } from "./oauth";
import { fromGoogleEvent, toGoogleEventPayload } from "./mapper";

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

export async function pushEventToGoogle(
  userEmail: string,
  eventDoc: PushableCalendarEvent,
  options?: { force?: boolean }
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
    const patchPayload = { ...payload } as Record<string, unknown>;
    if (eventDoc.allDay) {
      patchPayload.start = { ...(payload.start as object), dateTime: null };
      patchPayload.end = { ...(payload.end as object), dateTime: null };
    } else {
      patchPayload.start = { ...(payload.start as object), date: null };
      patchPayload.end = { ...(payload.end as object), date: null };
    }
    const { res } = await googleCalendarFetch(
      userEmail,
      `/calendars/${encodeURIComponent(targetCalId)}/events/${encodeURIComponent(eventDoc.googleEventId)}`,
      {
        method: "PATCH",
        body: JSON.stringify(patchPayload),
      }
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
    }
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
  googleEventType?: string | null
): Promise<void> {
  if (!googleEventId) return;
  if (!isEditableGoogleEventType(googleEventType)) return;
  const sessionInfo = await getGoogleCalendarSession(userEmail);
  if (!sessionInfo) return;

  const targetCalId = googleCalendarId || sessionInfo.calendarId || "primary";
  const { res } = await googleCalendarFetch(
    userEmail,
    `/calendars/${encodeURIComponent(targetCalId)}/events/${encodeURIComponent(googleEventId)}`,
    { method: "DELETE" }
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
      `/users/me/calendarList/${encodeURIComponent(calendarId)}`
    );
    if (!res.ok) return true;
    const data = (await res.json()) as { accessRole?: string };
    if (!data.accessRole) return true;
    return data.accessRole === "owner" || data.accessRole === "writer";
  } catch {
    return true;
  }
}

async function fetchAllGoogleEvents(
  userEmail: string,
  calendarId: string,
  timeMin: string,
  timeMax: string
): Promise<GoogleEventApiShape[]> {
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
      `/calendars/${encodeURIComponent(calendarId)}/events?${params.toString()}`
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

  return allGoogleEvents;
}

export async function syncGoogleCalendarForUser(
  userEmail: string,
  options?: {
    calendarId?: string;
    pushLocalToGoogle?: boolean;
  }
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

  const allGoogleEvents = await fetchAllGoogleEvents(userEmail, calendarId, timeMin, timeMax);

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
