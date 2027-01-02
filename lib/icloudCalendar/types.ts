export const CALDAV_BASE_URL = "https://caldav.icloud.com/";
export const SYNC_PAST_DAYS = 180;
export const SYNC_FUTURE_DAYS = 365;
export const MAX_REMOTE_EVENTS = 2000;
export const MAX_LOCAL_PUSH_BATCH = 100;
export const CALDAV_TIMEOUT_MS = 15000;

export interface PushableICloudEvent {
  title: string;
  description?: string;
  location?: string;
  startDate: Date | string;
  endDate: Date | string;
  allDay: boolean;
  recurrence?: string;
  category?: string;
  color?: string;
  syncToICloud?: boolean;
  icloudUid?: string | null;
  icloudUrl?: string | null;
  icloudCalendarUrl?: string | null;
  icloudCalendarName?: string | null;
  icloudEtag?: string | null;
  icloudSequence?: number | null;
  updatedAt?: Date | string | null;
}

export interface CalDavCalendar {
  url: string;
  displayName: string;
  ctag?: string;
  color?: string;
  readOnly?: boolean;
}

export interface CalDavAuth {
  appleId: string;
  appPassword: string;
}

export interface CalDavEventRecord {
  href: string;
  url: string;
  etag: string | null;
  calendarData: string;
}

export interface ParsedVEvent {
  uid: string;
  summary: string;
  description: string;
  location: string;
  startDate: Date;
  endDate: Date;
  allDay: boolean;
  recurrence: "none" | "daily" | "weekly" | "monthly";
  sequence: number;
  lastModified: Date | null;
  cancelled: boolean;
}

export interface ICloudSyncResult {
  pulled: number;
  updated: number;
  deleted: number;
  pushed: number;
  skipped: number;
  calendarUrl: string;
  calendarName: string;
  selectedCalendars: Array<{ url: string; name: string; color?: string }>;
  lastSyncedAt: string;
}

export class ICloudReconnectRequiredError extends Error {
  constructor(
    message = "iCloud 캘린더 인증이 만료되었거나 암호가 변경되었습니다. 다시 연결해 주세요.",
  ) {
    super(message);
    this.name = "ICloudReconnectRequiredError";
  }
}

export class ICloudConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ICloudConfigError";
  }
}
