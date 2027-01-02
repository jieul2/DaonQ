import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import { User } from "@/lib/auth";
import {
  encryptSecret,
  ICloudConfigError,
  ICloudReconnectRequiredError,
  listICloudCalendars,
} from "@/lib/icloudCalendar";
import { withAudit } from "@/lib/withAudit";

export const runtime = "nodejs";

async function handlePost(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json(
      { success: false, error: "인증되지 않은 사용자입니다." },
      { status: 401 },
    );
  }

  const body = (await req.json().catch(() => ({}))) as {
    appleId?: string;
    appPassword?: string;
  };
  const appleId = (body.appleId || "").trim();
  const appPassword = (body.appPassword || "").trim();

  if (!appleId || !appPassword) {
    return NextResponse.json(
      { success: false, error: "Apple ID와 앱 전용 암호를 모두 입력해 주세요." },
      { status: 400 },
    );
  }

  let calendars;
  try {
    calendars = await listICloudCalendars({ appleId, appPassword });
  } catch (err) {
    if (err instanceof ICloudReconnectRequiredError) {
      return NextResponse.json(
        { success: false, error: "Apple ID 또는 앱 전용 암호가 올바르지 않습니다." },
        { status: 401 },
      );
    }
    const msg =
      err instanceof Error ? err.message : "iCloud 캘린더 연결에 실패했습니다.";
    return NextResponse.json({ success: false, error: msg }, { status: 400 });
  }

  if (calendars.length === 0) {
    return NextResponse.json(
      { success: false, error: "동기화 가능한 VEVENT 캘린더를 찾지 못했습니다." },
      { status: 400 },
    );
  }

  let encryptedPassword: string;
  try {
    encryptedPassword = encryptSecret(appPassword);
  } catch (err) {
    if (err instanceof ICloudConfigError) {
      return NextResponse.json({ success: false, error: err.message }, { status: 500 });
    }
    return NextResponse.json(
      { success: false, error: "암호화 처리 중 오류가 발생했습니다." },
      { status: 500 },
    );
  }

  await dbConnect();
  const existingUser = await User.findOne({ email: session.user.email });
  const prevIc = existingUser?.icloudCalendar;
  const calUrlSet = new Set(calendars.map((c) => c.url));

  const prevSelected = Array.isArray(prevIc?.selectedCalendars)
    ? prevIc.selectedCalendars
        .filter((c: { url?: string }) => c?.url && calUrlSet.has(c.url))
        .map((c: { url: string }) => {
          const live = calendars.find((rc) => rc.url === c.url)!;
          return { url: live.url, name: live.displayName, color: live.color || "" };
        })
    : [];

  const selectedCalendars =
    prevSelected.length > 0
      ? prevSelected
      : calendars.map((c) => ({ url: c.url, name: c.displayName, color: c.color || "" }));

  const defaultCal =
    (prevIc?.calendarUrl && selectedCalendars.find((c: { url: string }) => c.url === prevIc.calendarUrl)) ||
    selectedCalendars[0];

  await User.findOneAndUpdate(
    { email: session.user.email },
    {
      $set: {
        "icloudCalendar.connected": true,
        "icloudCalendar.appleId": appleId,
        "icloudCalendar.appPasswordEncrypted": encryptedPassword,
        "icloudCalendar.calendarUrl": defaultCal.url,
        "icloudCalendar.calendarName": defaultCal.name,
        "icloudCalendar.selectedCalendars": selectedCalendars,
        "icloudCalendar.autoSync": true,
      },
    },
    { returnDocument: "after" },
  );

  return NextResponse.json(
    {
      success: true,
      connected: true,
      appleId,
      calendarUrl: defaultCal.url,
      calendarName: defaultCal.name,
      selectedCalendars,
      autoSync: true,
      calendars,
    },
    { status: 200 },
  );
}

export const POST = withAudit(handlePost, "iCloud 캘린더 연결");
