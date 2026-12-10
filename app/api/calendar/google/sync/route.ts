import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import {
  GoogleReconnectRequiredError,
  syncGoogleCalendarForUser,
} from "@/lib/googleCalendar";
import { withAudit } from "@/lib/withAudit";

async function handleSync(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json(
      { success: false, error: "인증되지 않은 사용자입니다." },
      { status: 401 },
    );
  }

  await dbConnect();

  let body: { calendarId?: string; pushLocalToGoogle?: boolean } = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  try {
    const result = await syncGoogleCalendarForUser(session.user.email, {
      calendarId: body.calendarId,
      pushLocalToGoogle: Boolean(body.pushLocalToGoogle),
    });
    return NextResponse.json({ success: true, ...result }, { status: 200 });
  } catch (err) {
    if (err instanceof GoogleReconnectRequiredError) {
      return NextResponse.json(
        { success: false, needsReconnect: true, error: err.message },
        { status: 401 },
      );
    }
    const message = err instanceof Error ? err.message : "Google 캘린더 동기화 실패";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export const POST = withAudit(handleSync, "Google 캘린더 양방향 동기화");
