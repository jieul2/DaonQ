import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  ICloudConfigError,
  ICloudReconnectRequiredError,
  syncICloudCalendarForUser,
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
    calendarUrl?: string;
    selectedCalendarUrls?: string[];
    pushLocalToICloud?: boolean;
  };

  try {
    const result = await syncICloudCalendarForUser(session.user.email, {
      calendarUrl: body.calendarUrl,
      selectedCalendarUrls: body.selectedCalendarUrls,
      pushLocalToICloud: Boolean(body.pushLocalToICloud),
    });

    return NextResponse.json({ success: true, ...result }, { status: 200 });
  } catch (err) {
    if (err instanceof ICloudReconnectRequiredError) {
      return NextResponse.json(
        { success: false, needsReconnect: true, error: err.message },
        { status: 401 },
      );
    }
    if (err instanceof ICloudConfigError) {
      return NextResponse.json(
        { success: false, error: err.message },
        { status: 500 },
      );
    }
    const msg =
      err instanceof Error ? err.message : "iCloud 캘린더 동기화 중 오류가 발생했습니다.";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export const POST = withAudit(handlePost, "iCloud 캘린더 동기화");
