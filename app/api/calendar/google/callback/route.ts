import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, User } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import {
  buildGoogleCalendarRedirectUri,
  exchangeGoogleCodeForTokens,
  fetchGoogleUserEmail,
  verifyGoogleOAuthState,
} from "@/lib/googleCalendar";

function buildReturnRedirect(origin: string, returnTo: string, params: Record<string, string>) {
  const url = new URL(returnTo || "/calendar", origin);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  return NextResponse.redirect(url);
}

export async function GET(req: NextRequest) {
  const forwardedProto = req.headers.get("x-forwarded-proto");
  const forwardedHost = req.headers.get("x-forwarded-host");
  const origin =
    forwardedProto && forwardedHost
      ? `${forwardedProto}://${forwardedHost}`
      : req.nextUrl.origin;

  const oauthError = req.nextUrl.searchParams.get("error");
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");

  const statePayload = state ? verifyGoogleOAuthState(state) : null;
  const returnTo = statePayload?.returnTo || "/calendar";

  if (oauthError) {
    return buildReturnRedirect(origin, returnTo, {
      googleSync: "error",
      reason: oauthError,
    });
  }

  if (!code || !statePayload) {
    return buildReturnRedirect(origin, returnTo, {
      googleSync: "error",
      reason: "invalid_state",
    });
  }

  const session = await getServerSession(authOptions);
  if (session?.user?.email && session.user.email !== statePayload.email) {
    return buildReturnRedirect(origin, returnTo, {
      googleSync: "error",
      reason: "session_mismatch",
    });
  }

  try {
    const redirectUri = buildGoogleCalendarRedirectUri(origin);
    const tokens = await exchangeGoogleCodeForTokens(code, redirectUri);
    const googleEmail = await fetchGoogleUserEmail(tokens.access_token);

    await dbConnect();
    const expiresIn = typeof tokens.expires_in === "number" ? tokens.expires_in : 3600;
    const updateSet: Record<string, unknown> = {
      "googleCalendar.connected": true,
      "googleCalendar.accessToken": tokens.access_token,
      "googleCalendar.tokenExpiresAt": new Date(Date.now() + expiresIn * 1000),
      "googleCalendar.autoSync": true,
    };
    if (googleEmail) {
      updateSet["googleCalendar.googleEmail"] = googleEmail;
    }
    if (tokens.refresh_token) {
      updateSet["googleCalendar.refreshToken"] = tokens.refresh_token;
    }

    await User.findOneAndUpdate(
      { email: statePayload.email },
      { $set: updateSet },
      { returnDocument: "after" },
    );

    return buildReturnRedirect(origin, returnTo, {
      googleSync: "connected",
    });
  } catch (err) {
    console.error("Google Calendar OAuth callback error:", err);
    return buildReturnRedirect(origin, returnTo, {
      googleSync: "error",
      reason: "token_exchange_failed",
    });
  }
}
