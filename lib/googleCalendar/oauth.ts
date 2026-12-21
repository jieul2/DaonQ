import crypto from "crypto";
import { User } from "@/lib/auth";
import {
  GOOGLE_CALENDAR_API_BASE,
  GOOGLE_CALENDAR_SCOPES,
  GOOGLE_OAUTH_AUTH_URL,
  GOOGLE_OAUTH_TOKEN_URL,
  GOOGLE_USERINFO_URL,
  GoogleReconnectRequiredError,
  type GoogleOAuthStatePayload,
} from "./types";

function getStateSecret(): string {
  const secret = process.env.NEXTAUTH_SECRET || process.env.GOOGLE_CLIENT_SECRET;
  if (!secret) {
    throw new Error("OAuth state secret is not configured.");
  }
  return secret;
}

export function getGoogleOAuthCredentials() {
  const clientId = process.env.GOOGLE_CLIENT_ID || "";
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET || "";
  return { clientId, clientSecret };
}

export function buildGoogleCalendarRedirectUri(origin: string): string {
  return `${origin.replace(/\/$/, "")}/api/calendar/google/callback`;
}

export function createGoogleOAuthState(email: string, returnTo = "/calendar"): string {
  const payload: GoogleOAuthStatePayload = {
    email,
    returnTo: returnTo.startsWith("/") ? returnTo : "/calendar",
    exp: Date.now() + 10 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getStateSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyGoogleOAuthState(state: string): GoogleOAuthStatePayload | null {
  const parts = state.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getStateSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as GoogleOAuthStatePayload;
    if (!parsed?.email || typeof parsed.exp !== "number" || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function buildGoogleCalendarAuthUrl(params: {
  origin: string;
  email: string;
  returnTo?: string;
}): string {
  const { clientId } = getGoogleOAuthCredentials();
  const redirectUri = buildGoogleCalendarRedirectUri(params.origin);
  const state = createGoogleOAuthState(params.email, params.returnTo || "/calendar");

  const search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: GOOGLE_CALENDAR_SCOPES,
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    login_hint: params.email,
    state,
  });

  return `${GOOGLE_OAUTH_AUTH_URL}?${search.toString()}`;
}

export async function exchangeGoogleCodeForTokens(code: string, redirectUri: string) {
  const { clientId, clientSecret } = getGoogleOAuthCredentials();
  const res = await fetch(GOOGLE_OAUTH_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });

  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || data.error || "Google 토큰 발급에 실패했습니다.");
  }

  return data as {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
    scope?: string;
  };
}

export async function fetchGoogleUserEmail(accessToken: string): Promise<string | undefined> {
  try {
    const res = await fetch(GOOGLE_USERINFO_URL, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return undefined;
    const data = (await res.json()) as { email?: string };
    return data.email;
  } catch {
    return undefined;
  }
}

export async function refreshGoogleAccessToken(
  userDoc: InstanceType<typeof User>
): Promise<string> {
  const refreshToken = userDoc.googleCalendar?.refreshToken;
  if (!refreshToken) {
    userDoc.googleCalendar.connected = false;
    await userDoc.save();
    throw new GoogleReconnectRequiredError();
  }

  const { clientId, clientSecret } = getGoogleOAuthCredentials();
  const res = await fetch(GOOGLE_OAUTH_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      refresh_token: refreshToken,
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "refresh_token",
    }),
  });

  const data = await res.json();
  if (!res.ok || !data.access_token) {
    if (data.error === "invalid_grant") {
      userDoc.googleCalendar.connected = false;
      userDoc.googleCalendar.accessToken = undefined;
      userDoc.googleCalendar.refreshToken = undefined;
      await userDoc.save();
      throw new GoogleReconnectRequiredError();
    }
    throw new Error(data.error_description || data.error || "Google 액세스 토큰 갱신 실패");
  }

  const expiresIn = typeof data.expires_in === "number" ? data.expires_in : 3600;
  userDoc.googleCalendar.accessToken = data.access_token;
  userDoc.googleCalendar.tokenExpiresAt = new Date(Date.now() + expiresIn * 1000);
  if (data.refresh_token) {
    userDoc.googleCalendar.refreshToken = data.refresh_token;
  }
  await userDoc.save();

  return data.access_token as string;
}

export async function getGoogleCalendarSession(userEmail: string) {
  const userDoc = await User.findOne({ email: userEmail });
  if (!userDoc?.googleCalendar?.connected) {
    return null;
  }

  let accessToken: string | undefined = userDoc.googleCalendar.accessToken;
  const expiresAt = userDoc.googleCalendar.tokenExpiresAt
    ? new Date(userDoc.googleCalendar.tokenExpiresAt).getTime()
    : 0;

  if (!accessToken || Date.now() >= expiresAt - 60_000) {
    accessToken = await refreshGoogleAccessToken(userDoc);
  }

  return {
    userDoc,
    accessToken,
    calendarId: (userDoc.googleCalendar.calendarId as string) || "primary",
    autoSync: userDoc.googleCalendar.autoSync !== false,
  };
}

export async function googleCalendarFetch(
  userEmail: string,
  path: string,
  init?: RequestInit
): Promise<{ res: Response; calendarId: string; userDoc: InstanceType<typeof User> }> {
  const sessionInfo = await getGoogleCalendarSession(userEmail);
  if (!sessionInfo) {
    throw new GoogleReconnectRequiredError("Google 캘린더가 연결되어 있지 않습니다.");
  }

  const execute = (token: string) =>
    fetch(`${GOOGLE_CALENDAR_API_BASE}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers || {}),
        Authorization: `Bearer ${token}`,
      },
    });

  let res = await execute(sessionInfo.accessToken);
  if (res.status === 401) {
    const freshToken = await refreshGoogleAccessToken(sessionInfo.userDoc);
    res = await execute(freshToken);
  }

  return { res, calendarId: sessionInfo.calendarId, userDoc: sessionInfo.userDoc };
}
