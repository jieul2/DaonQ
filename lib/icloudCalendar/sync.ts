import crypto from "node:crypto";
import dbConnect from "@/lib/mongodb";
import { User } from "@/lib/auth";
import CalendarEvent from "@/models/CalendarEvent";
import { decryptSecret } from "./crypto";
import {
  deleteEventResource,
  getEventEtagAndData,
  listICloudCalendars,
  putEvent,
  queryEvents,
} from "./caldav";
import { buildVEventIcs, parseVEventIcs } from "./ics";
import { areEventsContentEqual, fromICloudEvent } from "./mapper";
import {
  ICloudReconnectRequiredError,
  MAX_LOCAL_PUSH_BATCH,
  SYNC_FUTURE_DAYS,
  SYNC_PAST_DAYS,
  type CalDavAuth,
  type ICloudSyncResult,
  type PushableICloudEvent,
} from "./types";

interface StoredSelectedCalendar {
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

  return {
    auth: { appleId: ic.appleId, appPassword },
    appleId: ic.appleId,
    calendarUrl: ic.calendarUrl || selected[0]?.url || "",
    calendarName: ic.calendarName || selected[0]?.name || "",
    selectedCalendars: selected,
    autoSync: ic.autoSync !== false,
    lastSyncedAt: ic.lastSyncedAt ? new Date(ic.lastSyncedAt) : null,
  };
}

function buildEventUrl(calendarUrl: string, uid: string): string {
  const base = calendarUrl.replace(/\/+$/, "");
  return `${base}/${encodeURIComponent(uid)}.ics`;
}

export async function pushEventToICloud(
  userEmail: string,
  eventDoc: PushableICloudEvent,
  options?: { force?: boolean },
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

  const targetCalUrl =
    eventDoc.icloudCalendarUrl ||
    session.calendarUrl ||
    session.selectedCalendars[0]?.url;

  if (!targetCalUrl) {
    throw new Error("동기화할 iCloud 대상 캘린더가 선택되지 않았습니다.");
  }

  const matchedCal = session.selectedCalendars.find((c) => c.url === targetCalUrl);
  const targetCalName =
    eventDoc.icloudCalendarName || matchedCal?.name || session.calendarName || "캘린더";

  const isUpdate = Boolean(eventDoc.icloudUrl && eventDoc.icloudUid);
  const uid = eventDoc.icloudUid || `${crypto.randomUUID()}@daonq.me`;
  const eventUrl = eventDoc.icloudUrl || buildEventUrl(targetCalUrl, uid);
  const nextSeq = isUpdate ? Math.max(0, Number(eventDoc.icloudSequence ?? 0)) + 1 : 0;
  const now = new Date();

  const icsBody = buildVEventIcs(eventDoc, { uid, sequence: nextSeq, dtStamp: now });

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
    if (putRes.status === 200 || putRes.status === 201 || putRes.status === 204) {
      const etag = putRes.etag || (await getEventEtagAndData(session.auth, eventUrl))?.etag || null;
      return buildResult(etag);
    }

    if (putRes.status === 412) {
      const existing = await getEventEtagAndData(session.auth, eventUrl);
      const retryRes = await putEvent(session.auth, eventUrl, icsBody, {
        ifMatch: existing?.etag || undefined,
      });
      if (retryRes.status === 200 || retryRes.status === 201 || retryRes.status === 204) {
        const finalEtag =
          retryRes.etag || (await getEventEtagAndData(session.auth, eventUrl))?.etag || null;
        return buildResult(finalEtag);
      }
    }

    throw new Error(`iCloud 일정 생성 실패 (HTTP ${putRes.status})`);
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
      throw new Error(`iCloud 일정 재생성 실패 (HTTP ${recreateRes.status})`);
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
        throw new Error(`iCloud 일정 재생성 실패 (HTTP ${recreateRes.status})`);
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

    throw new Error(`iCloud 일정 업데이트 실패 (HTTP ${putRes.status})`);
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

export async function syncICloudCalendarForUser(
  userEmail: string,
  options?: {
    calendarUrl?: string;
    selectedCalendarUrls?: string[];
    pushLocalToICloud?: boolean;
  },
): Promise<ICloudSyncResult> {
  const session = await getICloudCalendarSession(userEmail);
  if (!session) {
    throw new ICloudReconnectRequiredError("iCloud 캘린더가 연결되어 있지 않습니다.");
  }

  const remoteCalendars = await listICloudCalendars(session.auth);
  if (remoteCalendars.length === 0) {
    throw new Error("iCloud 계정에 동기화 가능한 VEVENT 캘린더가 없습니다.");
  }

  const calMap = new Map(remoteCalendars.map((c) => [c.url, c]));

  let targetCalendars: StoredSelectedCalendar[];
  if (options?.selectedCalendarUrls && options.selectedCalendarUrls.length > 0) {
    targetCalendars = options.selectedCalendarUrls
      .map((u) => calMap.get(u))
      .filter((c): c is NonNullable<typeof c> => Boolean(c))
      .map((c) => ({ url: c.url, name: c.displayName, color: c.color }));
  } else if (session.selectedCalendars.length > 0) {
    targetCalendars = session.selectedCalendars
      .map((sc) => {
        const live = calMap.get(sc.url);
        return live
          ? { url: live.url, name: live.displayName, color: live.color }
          : null;
      })
      .filter((c): c is NonNullable<typeof c> => Boolean(c));
  } else if (session.calendarUrl && calMap.has(session.calendarUrl)) {
    const live = calMap.get(session.calendarUrl)!;
    targetCalendars = [{ url: live.url, name: live.displayName, color: live.color }];
  } else {
    targetCalendars = [
      {
        url: remoteCalendars[0].url,
        name: remoteCalendars[0].displayName,
        color: remoteCalendars[0].color,
      },
    ];
  }

  if (targetCalendars.length === 0) {
    targetCalendars = [
      {
        url: remoteCalendars[0].url,
        name: remoteCalendars[0].displayName,
        color: remoteCalendars[0].color,
      },
    ];
  }

  const defaultPushCal =
    (options?.calendarUrl && targetCalendars.find((c) => c.url === options.calendarUrl)) ||
    targetCalendars.find((c) => c.url === session.calendarUrl) ||
    targetCalendars[0];

  const now = new Date();
  const timeMin = new Date(now.getTime() - SYNC_PAST_DAYS * 24 * 60 * 60 * 1000);
  const timeMax = new Date(now.getTime() + SYNC_FUTURE_DAYS * 24 * 60 * 60 * 1000);

  let pulled = 0;
  let updated = 0;
  let deleted = 0;
  let pushed = 0;
  let skipped = 0;

  for (const cal of targetCalendars) {
    const records = await queryEvents(session.auth, cal.url, timeMin, timeMax);
    const activeUids = new Set<string>();

    for (const rec of records) {
      const parsed = parseVEventIcs(rec.calendarData);
      if (!parsed) {
        skipped += 1;
        continue;
      }

      if (parsed.cancelled) {
        const res = await CalendarEvent.deleteOne({
          authorEmail: userEmail,
          icloudUid: parsed.uid,
        });
        if (res.deletedCount > 0) deleted += res.deletedCount;
        continue;
      }

      activeUids.add(parsed.uid);
      const mapped = fromICloudEvent(parsed, {
        url: rec.url,
        calendarUrl: cal.url,
        calendarName: cal.name,
        calendarColor: cal.color,
        etag: rec.etag,
      });

      const existing = await CalendarEvent.findOne({
        authorEmail: userEmail,
        icloudUid: parsed.uid,
      });

      if (!existing) {
        await CalendarEvent.create({
          ...mapped,
          authorEmail: userEmail,
          calendarType: "personal",
          source: "icloud",
          syncToICloud: true,
          syncToGoogle: false,
          createdAt: new Date(),
          updatedAt: mapped.icloudUpdatedAt,
        });
        pulled += 1;
        continue;
      }

      const localUpdatedMs = existing.updatedAt ? new Date(existing.updatedAt).getTime() : 0;
      const prevSyncMs = existing.icloudUpdatedAt
        ? new Date(existing.icloudUpdatedAt).getTime()
        : 0;
      const remoteUpdatedMs = mapped.icloudUpdatedAt.getTime();
      const contentSame = areEventsContentEqual(existing, parsed);

      const hasLocalEdit =
        prevSyncMs > 0
          ? localUpdatedMs > prevSyncMs + 2000
          : localUpdatedMs > remoteUpdatedMs + 2000;

      if (hasLocalEdit && localUpdatedMs >= remoteUpdatedMs) {
        if (!contentSame) {
          try {
            const pushedRes = await pushEventToICloud(userEmail, existing, { force: true });
            if (pushedRes) {
              existing.icloudEtag = pushedRes.icloudEtag;
              existing.icloudUpdatedAt = pushedRes.icloudUpdatedAt;
              existing.icloudSequence = pushedRes.icloudSequence;
              existing.updatedAt = pushedRes.icloudUpdatedAt;
              await existing.save();
              pushed += 1;
            }
          } catch (err) {
            console.warn("iCloud push conflict warning during sync:", err);
            skipped += 1;
          }
        }
        continue;
      }

      const colorChanged = Boolean(cal.color && existing.color !== cal.color);
      const etagChanged = Boolean(rec.etag && existing.icloudEtag !== rec.etag);
      const calNameChanged = existing.icloudCalendarName !== cal.name;
      const categoryChanged = existing.source === "icloud" && existing.category !== mapped.category;

      if (!contentSame || etagChanged || colorChanged || calNameChanged || categoryChanged) {
        existing.title = mapped.title;
        existing.description = mapped.description;
        existing.location = mapped.location;
        existing.startDate = mapped.startDate;
        existing.endDate = mapped.endDate;
        existing.allDay = mapped.allDay;
        existing.recurrence = mapped.recurrence;
        if (existing.source === "icloud") existing.category = mapped.category;
        if (cal.color) existing.color = cal.color;
        existing.icloudUrl = mapped.icloudUrl;
        existing.icloudCalendarUrl = cal.url;
        existing.icloudCalendarName = cal.name;
        existing.icloudEtag = mapped.icloudEtag;
        existing.icloudUpdatedAt = mapped.icloudUpdatedAt;
        existing.icloudSequence = mapped.icloudSequence;
        existing.updatedAt = mapped.icloudUpdatedAt;
        await existing.save();
        updated += 1;
      }
    }

    // Clean up deleted remote events scoped strictly to this calendar & window
    const staleQuery: Record<string, unknown> = {
      authorEmail: userEmail,
      source: "icloud",
      icloudCalendarUrl: cal.url,
      startDate: { $gte: timeMin, $lte: timeMax },
    };
    if (activeUids.size > 0) {
      staleQuery.icloudUid = { $nin: Array.from(activeUids) };
    }
    const staleRes = await CalendarEvent.deleteMany(staleQuery);
    if (staleRes.deletedCount > 0) {
      deleted += staleRes.deletedCount;
    }
  }

  // Optional: push local events that do not yet exist on iCloud
  if (options?.pushLocalToICloud) {
    const localCandidates = await CalendarEvent.find({
      authorEmail: userEmail,
      $or: [{ icloudUid: null }, { icloudUid: { $exists: false } }, { icloudUid: "" }],
      syncToICloud: { $ne: false },
    })
      .sort({ startDate: 1 })
      .limit(MAX_LOCAL_PUSH_BATCH);

    for (const doc of localCandidates) {
      try {
        const res = await pushEventToICloud(
          userEmail,
          {
            title: doc.title,
            description: doc.description,
            location: doc.location,
            startDate: doc.startDate,
            endDate: doc.endDate,
            allDay: doc.allDay,
            recurrence: doc.recurrence,
            syncToICloud: doc.syncToICloud,
            icloudCalendarUrl: defaultPushCal.url,
            icloudCalendarName: defaultPushCal.name,
            updatedAt: doc.updatedAt,
          },
          { force: true },
        );
        if (res) {
          doc.icloudUid = res.icloudUid;
          doc.icloudUrl = res.icloudUrl;
          doc.icloudCalendarUrl = res.icloudCalendarUrl;
          doc.icloudCalendarName = res.icloudCalendarName;
          doc.icloudEtag = res.icloudEtag;
          doc.icloudUpdatedAt = res.icloudUpdatedAt;
          doc.icloudSequence = res.icloudSequence;
          doc.updatedAt = res.icloudUpdatedAt;
          await doc.save();
          pushed += 1;
        }
      } catch (err) {
        console.warn("iCloud local push warning:", err);
        skipped += 1;
      }
    }
  }

  const syncedAt = new Date();
  await User.updateOne(
    { email: userEmail },
    {
      $set: {
        "icloudCalendar.calendarUrl": defaultPushCal.url,
        "icloudCalendar.calendarName": defaultPushCal.name,
        "icloudCalendar.selectedCalendars": targetCalendars,
        "icloudCalendar.lastSyncedAt": syncedAt,
      },
    },
  );

  return {
    pulled,
    updated,
    deleted,
    pushed,
    skipped,
    calendarUrl: defaultPushCal.url,
    calendarName: defaultPushCal.name,
    selectedCalendars: targetCalendars,
    lastSyncedAt: syncedAt.toISOString(),
  };
}
