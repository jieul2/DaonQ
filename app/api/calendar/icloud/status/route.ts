import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import { User } from "@/lib/auth";
import CalendarEvent from "@/models/CalendarEvent";
import {
  getICloudCalendarSession,
  ICloudConfigError,
  ICloudReconnectRequiredError,
  listICloudCalendars,
} from "@/lib/icloudCalendar";
import type { ICloudCalendarListItem } from "@/components/calendar/calendarTypes";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "인증되지 않은 사용자입니다." }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const withCalendars = searchParams.get("withCalendars") === "true";

  await dbConnect();
  const userDoc = await User.findOne({ email: session.user.email });
  const ic = userDoc?.icloudCalendar;

  if (!ic?.connected || !ic.appleId || !ic.appPasswordEncrypted) {
    return NextResponse.json({
      connected: false,
      calendarUrl: "",
      autoSync: true,
      selectedCalendars: [],
      lastSyncedAt: null,
    });
  }

  let calendars: ICloudCalendarListItem[] | undefined;
  let needsReconnect = false;

  if (withCalendars) {
    try {
      const icSession = await getICloudCalendarSession(session.user.email);
      if (icSession) {
        calendars = await listICloudCalendars(icSession.auth);
      }
    } catch (err) {
      if (err instanceof ICloudReconnectRequiredError) {
        needsReconnect = true;
        await User.updateOne(
          { email: session.user.email },
          { $set: { "icloudCalendar.connected": false } },
        );
      } else if (!(err instanceof ICloudConfigError)) {
        console.warn("iCloud calendar list warning:", err instanceof Error ? err.message : "unknown");
      }
    }
  }

  if (needsReconnect) {
    return NextResponse.json({
      connected: false,
      needsReconnect: true,
      calendarUrl: "",
      autoSync: true,
      selectedCalendars: [],
      lastSyncedAt: null,
    });
  }

  const selectedCalendars = Array.isArray(ic.selectedCalendars)
    ? ic.selectedCalendars.map((c: { url: string; name?: string; color?: string }) => ({
        url: c.url,
        name: c.name || "캘린더",
        color: c.color || undefined,
      }))
    : [];

  return NextResponse.json({
    connected: true,
    appleId: ic.appleId,
    calendarUrl: ic.calendarUrl || selectedCalendars[0]?.url || "",
    calendarName: ic.calendarName || selectedCalendars[0]?.name || "",
    selectedCalendars,
    lastSyncedAt: ic.lastSyncedAt || null,
    autoSync: ic.autoSync !== false,
    ...(calendars ? { calendars } : {}),
  });
}

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "인증되지 않은 사용자입니다." }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    calendarUrl?: string;
    calendarName?: string;
    selectedCalendarUrls?: string[];
    autoSync?: boolean;
  };

  await dbConnect();
  const updateSet: Record<string, unknown> = {};

  if (typeof body.autoSync === "boolean") {
    updateSet["icloudCalendar.autoSync"] = body.autoSync;
  }

  if (body.calendarUrl || Array.isArray(body.selectedCalendarUrls)) {
    let icSession;
    try {
      icSession = await getICloudCalendarSession(session.user.email);
    } catch (err) {
      if (err instanceof ICloudReconnectRequiredError) {
        return NextResponse.json(
          { success: false, needsReconnect: true, error: err.message },
          { status: 401 },
        );
      }
      throw err;
    }

    if (!icSession) {
      return NextResponse.json(
        { success: false, error: "iCloud 캘린더가 연결되어 있지 않습니다." },
        { status: 400 },
      );
    }

    const remoteCalendars = await listICloudCalendars(icSession.auth);
    const calMap = new Map(remoteCalendars.map((c) => [c.url, c]));

    if (Array.isArray(body.selectedCalendarUrls)) {
      const validSelected = body.selectedCalendarUrls
        .map((u) => calMap.get(u))
        .filter((c): c is NonNullable<typeof c> => Boolean(c))
        .map((c) => ({ url: c.url, name: c.displayName, color: c.color || "" }));

      if (validSelected.length === 0) {
        return NextResponse.json(
          { success: false, error: "최소 1개 이상의 iCloud 캘린더를 선택해 주세요." },
          { status: 400 },
        );
      }

      updateSet["icloudCalendar.selectedCalendars"] = validSelected;

      const requestedDefault = body.calendarUrl || icSession.calendarUrl;
      const defaultCal =
        validSelected.find((c) => c.url === requestedDefault) || validSelected[0];
      updateSet["icloudCalendar.calendarUrl"] = defaultCal.url;
      updateSet["icloudCalendar.calendarName"] = defaultCal.name;
    } else if (body.calendarUrl) {
      const target = calMap.get(body.calendarUrl);
      if (!target) {
        return NextResponse.json(
          { success: false, error: "선택한 iCloud 캘린더를 찾을 수 없습니다." },
          { status: 400 },
        );
      }
      updateSet["icloudCalendar.calendarUrl"] = target.url;
      updateSet["icloudCalendar.calendarName"] = target.displayName;
    }
  }

  if (Object.keys(updateSet).length === 0) {
    return NextResponse.json({ success: false, error: "변경할 설정이 없습니다." }, { status: 400 });
  }

  const updated = await User.findOneAndUpdate(
    { email: session.user.email },
    { $set: updateSet },
    { returnDocument: "after" },
  );

  const ic = updated?.icloudCalendar;
  return NextResponse.json({
    success: true,
    connected: Boolean(ic?.connected),
    appleId: ic?.appleId,
    calendarUrl: ic?.calendarUrl || "",
    calendarName: ic?.calendarName || "",
    selectedCalendars: Array.isArray(ic?.selectedCalendars) ? ic.selectedCalendars : [],
    autoSync: ic?.autoSync !== false,
    lastSyncedAt: ic?.lastSyncedAt || null,
  });
}

export async function DELETE(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "인증되지 않은 사용자입니다." }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const removeImported = searchParams.get("removeImported") === "true";

  await dbConnect();
  await User.updateOne(
    { email: session.user.email },
    {
      $set: {
        "icloudCalendar.connected": false,
        "icloudCalendar.appleId": null,
        "icloudCalendar.appPasswordEncrypted": null,
        "icloudCalendar.calendarUrl": null,
        "icloudCalendar.calendarName": null,
        "icloudCalendar.selectedCalendars": [],
        "icloudCalendar.lastSyncedAt": null,
      },
    },
  );

  if (removeImported) {
    await CalendarEvent.deleteMany({
      authorEmail: session.user.email,
      source: "icloud",
    });
  }

  return NextResponse.json({ success: true });
}
