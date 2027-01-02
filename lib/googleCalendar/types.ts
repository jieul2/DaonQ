export interface PushableCalendarEvent {
  title: string;
  description?: string;
  location?: string;
  startDate: Date | string;
  endDate: Date | string;
  allDay: boolean;
  recurrence?: string;
  color?: string;
  category?: string;
  syncToGoogle?: boolean;
  googleCalendarId?: string | null;
  googleEventId?: string | null;
  googleEventType?: string | null;
}

export interface GoogleOAuthStatePayload {
  email: string;
  returnTo: string;
  exp: number;
}

export interface GoogleEventApiShape {
  id: string;
  status?: string;
  eventType?: string;
  summary?: string;
  description?: string;
  location?: string;
  recurrence?: string[];
  htmlLink?: string;
  etag?: string;
  updated?: string;
  colorId?: string;
  start?: {
    date?: string;
    dateTime?: string;
    timeZone?: string;
  };
  end?: {
    date?: string;
    dateTime?: string;
    timeZone?: string;
  };
}

export const GOOGLE_OAUTH_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
export const GOOGLE_OAUTH_TOKEN_URL = "https://oauth2.googleapis.com/token";
export const GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v2/userinfo";
export const GOOGLE_CALENDAR_API_BASE = "https://www.googleapis.com/calendar/v3";

export const GOOGLE_CALENDAR_SCOPES = [
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/calendar.readonly",
  "https://www.googleapis.com/auth/userinfo.email",
].join(" ");

const READ_ONLY_GOOGLE_EVENT_TYPES = new Set([
  "birthday",
  "fromGmail",
  "focusTime",
  "outOfOffice",
  "workingLocation",
]);

export function isEditableGoogleEventType(eventType?: string | null): boolean {
  if (!eventType || eventType === "default") return true;
  return !READ_ONLY_GOOGLE_EVENT_TYPES.has(eventType);
}

export function getGoogleEventTypeLabel(eventType?: string | null): string | null {
  switch (eventType) {
    case "birthday":
      return "생일";
    case "fromGmail":
      return "Gmail 일정";
    case "focusTime":
      return "집중 시간";
    case "outOfOffice":
      return "부재중";
    case "workingLocation":
      return "근무 위치";
    default:
      return null;
  }
}

export class GoogleReconnectRequiredError extends Error {
  constructor(message = "Google 캘린더 인증이 만료되었습니다. 다시 연결해 주세요.") {
    super(message);
    this.name = "GoogleReconnectRequiredError";
  }
}
