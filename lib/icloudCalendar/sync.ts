import { User } from "@/lib/auth";
import CalendarEvent from "@/models/CalendarEvent";
import { listICloudCalendars, queryEvents } from "./caldav";
import { parseVEventIcs } from "./ics";
import { areEventsContentEqual, fromICloudEvent } from "./mapper";
import {
  deleteEventFromICloud,
  getICloudCalendarSession,
  pushEventToICloud,
  type ICloudSessionInfo,
  type StoredSelectedCalendar,
} from "./push";
import {
  ICloudReconnectRequiredError,
  MAX_LOCAL_PUSH_BATCH,
  SYNC_FUTURE_DAYS,
  SYNC_PAST_DAYS,
  type ICloudSyncResult,
} from "./types";

export {
  deleteEventFromICloud,
  getICloudCalendarSession,
  pushEventToICloud,
  type ICloudSessionInfo,
};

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
    targetCalendars.find((c) => c.url === session.calendarUrl && !calMap.get(c.url)?.readOnly) ||
    targetCalendars.find((c) => !calMap.get(c.url)?.readOnly) ||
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
        try {
          const upsertRes = await CalendarEvent.findOneAndUpdate(
            { authorEmail: userEmail, icloudUid: parsed.uid },
            {
              $setOnInsert: {
                ...mapped,
                authorEmail: userEmail,
                calendarType: "personal",
                source: "icloud",
                syncToICloud: true,
                syncToGoogle: false,
                createdAt: new Date(),
                updatedAt: mapped.icloudUpdatedAt,
              },
            },
            { upsert: true, includeResultMetadata: true },
          );
          if (!upsertRes.lastErrorObject?.updatedExisting) {
            pulled += 1;
          }
        } catch (err) {
          // Concurrent sync hit compound unique index — safe to ignore duplicate insert
          const mongoErr = err as { code?: number };
          if (mongoErr?.code !== 11000) throw err;
        }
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
    // Includes events created in DaonQ and already uploaded to iCloud (icloudUid present),
    // while guarding recently touched records (10s window) against in-flight uploads.
    const staleCutoff = new Date(Date.now() - 10_000);
    const staleQuery: Record<string, unknown> = {
      authorEmail: userEmail,
      icloudCalendarUrl: cal.url,
      icloudUid:
        activeUids.size > 0
          ? { $type: "string", $ne: "", $nin: Array.from(activeUids) }
          : { $type: "string", $ne: "" },
      startDate: { $gte: timeMin, $lte: timeMax },
      updatedAt: { $lte: staleCutoff },
    };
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
            category: doc.category,
            syncToICloud: doc.syncToICloud,
            icloudCalendarUrl: doc.icloudCalendarUrl || undefined,
            icloudCalendarName: doc.icloudCalendarName || undefined,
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
