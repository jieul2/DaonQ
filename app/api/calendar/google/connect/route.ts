import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  buildGoogleCalendarAuthUrl,
  getGoogleOAuthCredentials,
} from "@/lib/googleCalendar";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json(
      { success: false, error: "로그인이 필요합니다." },
      { status: 401 },
    );
  }

  const { clientId, clientSecret } = getGoogleOAuthCredentials();
  if (!clientId || !clientSecret) {
    return NextResponse.json(
      {
        success: false,
        error: "서버에 Google OAuth 환경 변수(GOOGLE_CLIENT_ID/SECRET)가 설정되어 있지 않습니다.",
      },
      { status: 500 },
    );
  }

  const rawReturnTo = req.nextUrl.searchParams.get("returnTo") || "/calendar";
  const safeReturnTo =
    rawReturnTo === "/settings/calendar" || rawReturnTo === "/calendar"
      ? rawReturnTo
      : "/calendar";

  const forwardedProto = req.headers.get("x-forwarded-proto");
  const forwardedHost = req.headers.get("x-forwarded-host");
  const origin =
    forwardedProto && forwardedHost
      ? `${forwardedProto}://${forwardedHost}`
      : req.nextUrl.origin;

  const authUrl = buildGoogleCalendarAuthUrl({
    origin,
    email: session.user.email,
    returnTo: safeReturnTo,
  });

  return NextResponse.redirect(authUrl);
}
