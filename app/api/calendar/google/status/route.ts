import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, User } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import CalendarEvent from "@/models/CalendarEvent";
import {
  GoogleReconnectRequiredError,
  listGoogleCalendars,
} from "@/lib/googleCalendar";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ success: false, error: "인증이 필요합니다." }, { status: 401 });
  }

  await dbConnect();
  const userDoc = await User.findOne({ email: session.user.email }).lean();
  const gc = userDoc?.googleCalendar;

  if (!gc?.connected) {
    return NextResponse.json({
      connected: false,
      calendarId: "primary",
      autoSync: true,
      lastSyncedAt: null,
    });
  }

  const withCalendars = req.nextUrl.searchParams.get("withCalendars") === "true";
  let calendars = undefined;
  let needsReconnect = false;

  if (withCalendars) {
    try {
      calendars = await listGoogleCalendars(session.user.email);
    } catch (err) {
      if (err instanceof GoogleReconnectRequiredError) {
        needsReconnect = true;
      } else {
        console.warn("Google Calendar list fetch warning:", err);
      }
    }
  }

  return NextResponse.json({
    connected: !needsReconnect,
    needsReconnect,
    googleEmail: gc.googleEmail || session.user.email,
    calendarId: gc.calendarId || "primary",
    lastSyncedAt: gc.lastSyncedAt ? new Date(gc.lastSyncedAt).toISOString() : null,
    autoSync: gc.autoSync !== false,
    ...(calendars ? { calendars } : {}),
  });
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ success: false, error: "인증이 필요합니다." }, { status: 401 });
  }

  await dbConnect();
  const body = (await req.json()) as {
    calendarId?: string;
    autoSync?: boolean;
  };

  const updateSet: Record<string, unknown> = {};
  if (typeof body.calendarId === "string" && body.calendarId.trim()) {
    updateSet["googleCalendar.calendarId"] = body.calendarId.trim();
  }
  if (typeof body.autoSync === "boolean") {
    updateSet["googleCalendar.autoSync"] = body.autoSync;
  }

  const updated = await User.findOneAndUpdate(
    { email: session.user.email },
    { $set: updateSet },
    { returnDocument: "after" },
  ).lean();

  const gc = updated?.googleCalendar;
  return NextResponse.json({
    success: true,
    connected: Boolean(gc?.connected),
    googleEmail: gc?.googleEmail || session.user.email,
    calendarId: gc?.calendarId || "primary",
    lastSyncedAt: gc?.lastSyncedAt ? new Date(gc.lastSyncedAt).toISOString() : null,
    autoSync: gc?.autoSync !== false,
  });
}

export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ success: false, error: "인증이 필요합니다." }, { status: 401 });
  }

  await dbConnect();
  const removeImported = req.nextUrl.searchParams.get("removeImported") === "true";

  await User.findOneAndUpdate(
    { email: session.user.email },
    {
      $set: {
        "googleCalendar.connected": false,
        "googleCalendar.accessToken": null,
        "googleCalendar.refreshToken": null,
        "googleCalendar.tokenExpiresAt": null,
      },
    },
  );

  if (removeImported) {
    await CalendarEvent.deleteMany({
      authorEmail: session.user.email,
      source: "google",
    });
  }

  return NextResponse.json({ success: true });
}
