import crypto from "node:crypto";
import dbConnect from "@/lib/mongodb";
import { User } from "@/lib/auth";
import { decryptSecret } from "./crypto";
import {
  deleteEventResource,
  getEventEtagAndData,
  putEvent,
} from "./caldav";
import { buildVEventIcs, parseVEventIcs } from "./ics";
import { formatICloudSummary } from "./mapper";
import {
  ICloudReconnectRequiredError,
  type CalDavAuth,
  type PushableICloudEvent,
} from "./types";

export interface StoredSelectedCalendar {
  url: string;
  name: string;
  color?: string;
}

export interface ICloudSessionInfo {
  auth: CalDavAuth;
  appleId: string;
  calendarUrl: string;
  calendarName: string;
  selectedCalendars: StoredSelectedCalendar[];
  autoSync: boolean;
  lastSyncedAt: Date | null;
  defaultCategoryLabels: Record<string, string>;
  syncBuiltinCategoriesToICloud: boolean;
  prefixBuiltinCategoryTag: boolean;
  builtinICloudCalendarUrl: string;
  builtinICloudCalendarName: string;
}

export async function getICloudCalendarSession(
  userEmail: string,
): Promise<ICloudSessionInfo | null> {
  await dbConnect();
  const userDoc = await User.findOne({ email: userEmail });
  const ic = userDoc?.icloudCalendar;
  if (!ic?.connected || !ic.appleId || !ic.appPasswordEncrypted) {
    return null;
  }

  let appPassword: string;
  try {
    appPassword = decryptSecret(ic.appPasswordEncrypted);
  } catch (err) {
    if (err instanceof ICloudReconnectRequiredError) {
      await User.updateOne(
        { email: userEmail },
        { $set: { "icloudCalendar.connected": false } },
      );
    }
    throw err;
  }

  const selected: StoredSelectedCalendar[] = Array.isArray(ic.selectedCalendars)
    ? ic.selectedCalendars
        .filter((c: StoredSelectedCalendar) => Boolean(c?.url))
        .map((c: StoredSelectedCalendar) => ({
          url: c.url,
          name: c.name || "캘린더",
          color: c.color || undefined,
        }))
    : [];

  const calPrefs = userDoc?.calendarPreferences;
  const defaultCategoryLabels: Record<string, string> = {};
  const savedCats = calPrefs?.defaultCategories;
  if (Array.isArray(savedCats)) {
    for (const c of savedCats) {
      if (c?.id && c?.label) defaultCategoryLabels[c.id] = c.label;
    }
  }

  return {
    auth: { appleId: ic.appleId, appPassword },
    appleId: ic.appleId,
    calendarUrl: ic.calendarUrl || selected[0]?.url || "",
    calendarName: ic.calendarName || selected[0]?.name || "",
    selectedCalendars: selected,
    autoSync: ic.autoSync !== false,
    lastSyncedAt: ic.lastSyncedAt ? new Date(ic.lastSyncedAt) : null,
    defaultCategoryLabels,
    syncBuiltinCategoriesToICloud: calPrefs?.syncBuiltinCategoriesToICloud === true,
    prefixBuiltinCategoryTag: calPrefs?.prefixBuiltinCategoryTag !== false,
    builtinICloudCalendarUrl: calPrefs?.builtinICloudCalendarUrl || "",
    builtinICloudCalendarName: calPrefs?.builtinICloudCalendarName || "",
  };
}

function buildEventUrl(calendarUrl: string, uid: string): string {
  const base = calendarUrl.replace(/\/+$/, "");
  // Apple iCloud CalDAV can reject URL-encoded '@' (%40) in .ics resource filenames
  const stem = uid.split("@")[0].replace(/[^a-zA-Z0-9._-]/g, "");
  return `${base}/${stem || encodeURIComponent(uid)}.ics`;
}

function formatPutError(
  action: string,
  status: number,
  calName: string,
  detail?: string,
): string {
  if (status === 403) {
    return `iCloud 일정 ${action} 거부 (HTTP 403, '${calName}'): 권한 또는 일정 형식을 확인해 주세요.${detail ? ` [${detail}]` : ""}`;
  }
  return `iCloud 일정 ${action} 실패 (HTTP ${status})${detail ? ` [${detail}]` : ""}`;
}

export async function pushEventToICloud(
  userEmail: string,
  eventDoc: PushableICloudEvent,
  options?: {
    force?: boolean;
    previousUrl?: string | null;
    previousCalendarUrl?: string | null;
    previousEtag?: string | null;
  },
): Promise<{
  icloudUid: string;
  icloudUrl: string;
  icloudCalendarUrl: string;
  icloudCalendarName: string;
  icloudEtag?: string;
  icloudUpdatedAt: Date;
  icloudSequence: number;
} | null> {
  if (eventDoc.syncToICloud === false) return null;
  const session = await getICloudCalendarSession(userEmail);
  if (!session || (!session.autoSync && !options?.force)) return null;

  const isBuiltinCategory =
    Boolean(eventDoc.category) &&
    !String(eventDoc.category).startsWith("icloud:") &&
    !eventDoc.icloudCalendarUrl;

  if (isBuiltinCategory && !session.syncBuiltinCategoriesToICloud) {
    return null;
  }

  const targetCalUrl =
    eventDoc.icloudCalendarUrl ||
    (isBuiltinCategory && session.builtinICloudCalendarUrl
      ? session.builtinICloudCalendarUrl
      : "") ||
    session.calendarUrl ||
    session.selectedCalendars[0]?.url;
  if (!targetCalUrl) {
    throw new Error("동기화할 iCloud 대상 캘린더가 선택되지 않았습니다.");
  }

  const matchedCal = session.selectedCalendars.find((c) => c.url === targetCalUrl);
  const targetCalName =
    eventDoc.icloudCalendarName ||
    (isBuiltinCategory && session.builtinICloudCalendarName
      ? session.builtinICloudCalendarName
      : "") ||
    matchedCal?.name ||
    session.calendarName ||
    "캘린더";

  const isCrossCalendarMove = Boolean(
    eventDoc.icloudUid &&
      options?.previousUrl &&
      options?.previousCalendarUrl &&
      options.previousCalendarUrl !== targetCalUrl,
  );
  const isUpdate = Boolean(eventDoc.icloudUrl && eventDoc.icloudUid) && !isCrossCalendarMove;
  const uid = eventDoc.icloudUid || `${crypto.randomUUID()}@daonq.me`;
  const eventUrl = isCrossCalendarMove
    ? buildEventUrl(targetCalUrl, uid)
    : eventDoc.icloudUrl || buildEventUrl(targetCalUrl, uid);
  const nextSeq =
    isUpdate || isCrossCalendarMove
      ? Math.max(0, Number(eventDoc.icloudSequence ?? 0)) + 1
      : 0;
  const now = new Date();

  const summary = formatICloudSummary(
    eventDoc.title,
    eventDoc.category,
    session.defaultCategoryLabels,
    { enablePrefix: session.prefixBuiltinCategoryTag },
  );
  const icsBody = buildVEventIcs(
    {
      title: summary,
      description: eventDoc.description,
      location: eventDoc.location,
      startDate: eventDoc.startDate,
      endDate: eventDoc.endDate,
      allDay: Boolean(eventDoc.allDay),
      recurrence: eventDoc.recurrence,
    },
    { uid, sequence: nextSeq, dtStamp: now },
  );

  const buildResult = (etag: string | null) => ({
    icloudUid: uid,
    icloudUrl: eventUrl,
    icloudCalendarUrl: targetCalUrl,
    icloudCalendarName: targetCalName,
    icloudEtag: etag ?? undefined,
    icloudUpdatedAt: now,
    icloudSequence: nextSeq,
  });

  if (!isUpdate) {
    const putRes = await putEvent(session.auth, eventUrl, icsBody, { ifNoneMatch: true });
    let createdEtag: string | null = null;
    if (putRes.status === 200 || putRes.status === 201 || putRes.status === 204) {
      createdEtag = putRes.etag || (await getEventEtagAndData(session.auth, eventUrl))?.etag || null;
    } else if (putRes.status === 412) {
      const existing = await getEventEtagAndData(session.auth, eventUrl);
      const retryRes = await putEvent(session.auth, eventUrl, icsBody, {
        ifMatch: existing?.etag || undefined,
      });
      if (retryRes.status !== 200 && retryRes.status !== 201 && retryRes.status !== 204) {
        throw new Error(
          formatPutError(
            isCrossCalendarMove ? "이동" : "생성",
            retryRes.status,
            targetCalName,
            retryRes.errorDetail,
          ),
        );
      }
      createdEtag =
        retryRes.etag || (await getEventEtagAndData(session.auth, eventUrl))?.etag || null;
    } else {
      throw new Error(
        formatPutError(
          isCrossCalendarMove ? "이동" : "생성",
          putRes.status,
          targetCalName,
          putRes.errorDetail,
        ),
      );
    }
    if (isCrossCalendarMove && options?.previousUrl) {
      await deleteEventResource(session.auth, options.previousUrl, options.previousEtag).catch(
        (err) => console.warn("iCloud old calendar cleanup warning:", err),
      );
    }
    return buildResult(createdEtag);
  }

  // Update existing remote event
  let currentEtag = eventDoc.icloudEtag || null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const putRes = await putEvent(session.auth, eventUrl, icsBody, {
      ifMatch: currentEtag || undefined,
    });

    if (putRes.status === 200 || putRes.status === 201 || putRes.status === 204) {
      const finalEtag =
        putRes.etag || (await getEventEtagAndData(session.auth, eventUrl))?.etag || null;
      return buildResult(finalEtag);
    }

    if (putRes.status === 404 || putRes.status === 410) {
      const recreateRes = await putEvent(session.auth, eventUrl, icsBody, {
        ifNoneMatch: true,
      });
      if (recreateRes.status === 200 || recreateRes.status === 201 || recreateRes.status === 204) {
        const finalEtag =
          recreateRes.etag || (await getEventEtagAndData(session.auth, eventUrl))?.etag || null;
        return buildResult(finalEtag);
      }
      throw new Error(
        formatPutError("재생성", recreateRes.status, targetCalName, recreateRes.errorDetail),
      );
    }

    if (putRes.status === 412 && attempt === 0) {
      const latest = await getEventEtagAndData(session.auth, eventUrl);
      if (!latest) {
        const recreateRes = await putEvent(session.auth, eventUrl, icsBody, {
          ifNoneMatch: true,
        });
        if (recreateRes.status === 200 || recreateRes.status === 201 || recreateRes.status === 204) {
          return buildResult(recreateRes.etag);
        }
        throw new Error(
          formatPutError("재생성", recreateRes.status, targetCalName, recreateRes.errorDetail),
        );
      }

      if (latest.calendarData) {
        const remoteParsed = parseVEventIcs(latest.calendarData);
        const localUpdatedMs = eventDoc.updatedAt
          ? new Date(eventDoc.updatedAt).getTime()
          : now.getTime();
        const remoteUpdatedMs = remoteParsed?.lastModified?.getTime() ?? 0;
        if (remoteParsed && remoteUpdatedMs > localUpdatedMs) {
          // Remote is strictly newer — do not overwrite
          return null;
        }
      }

      currentEtag = latest.etag;
      continue;
    }

    throw new Error(
      formatPutError("업데이트", putRes.status, targetCalName, putRes.errorDetail),
    );
  }

  return null;
}

export async function deleteEventFromICloud(
  userEmail: string,
  eventDoc: { icloudUrl?: string | null; icloudEtag?: string | null; syncToICloud?: boolean },
): Promise<void> {
  if (!eventDoc.icloudUrl || eventDoc.syncToICloud === false) return;
  const session = await getICloudCalendarSession(userEmail);
  if (!session || !session.autoSync) return;
  await deleteEventResource(session.auth, eventDoc.icloudUrl, eventDoc.icloudEtag);
}
