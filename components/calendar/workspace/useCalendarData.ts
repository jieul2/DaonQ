"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import type { SaveStatus } from "@/components/common/SaveStatusIndicator";
import { toast } from "@/lib/toast";
import type {
  CalendarCategoryPreferences,
  CalendarEvent,
  GoogleCalendarStatus,
  ICloudCalendarStatus,
} from "../calendarTypes";
import { DEFAULT_CATEGORIES } from "../calendarTypes";

function formatNowTime(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(
    now.getMinutes()
  ).padStart(2, "0")}`;
}

export function useCalendarData() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [savedTimeStr, setSavedTimeStr] = useState<string>("");

  const [googleStatus, setGoogleStatus] = useState<GoogleCalendarStatus | null>(
    null
  );
  const [isSyncingGoogle, setIsSyncingGoogle] = useState(false);

  const [icloudStatus, setICloudStatus] = useState<ICloudCalendarStatus | null>(
    null
  );
  const [isSyncingICloud, setIsSyncingICloud] = useState(false);

  const [categoryPrefs, setCategoryPrefs] = useState<CalendarCategoryPreferences>({
    showDefaultCategories: true,
    syncBuiltinCategoriesToICloud: false,
    prefixBuiltinCategoryTag: true,
    builtinICloudCalendarUrl: "",
    builtinICloudCalendarName: "",
    defaultCategories: DEFAULT_CATEGORIES,
  });

  useEffect(() => {
    let ignore = false;
    async function loadCategories() {
      try {
        const res = await fetch("/api/calendar/categories", { cache: "no-store" });
        if (res.ok && !ignore) {
          const data = await res.json();
          setCategoryPrefs({
            showDefaultCategories: data.showDefaultCategories !== false,
            syncBuiltinCategoriesToICloud: data.syncBuiltinCategoriesToICloud === true,
            prefixBuiltinCategoryTag: data.prefixBuiltinCategoryTag !== false,
            builtinICloudCalendarUrl: data.builtinICloudCalendarUrl || "",
            builtinICloudCalendarName: data.builtinICloudCalendarName || "",
            defaultCategories:
              Array.isArray(data.defaultCategories) && data.defaultCategories.length > 0
                ? data.defaultCategories
                : DEFAULT_CATEGORIES,
          });
        }
      } catch {
        // fallback to DEFAULT_CATEGORIES silently
      }
    }
    loadCategories();
    return () => {
      ignore = true;
    };
  }, []);

  const fetchEvents = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/calendar");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setEvents(data);
        }
      }
    } catch (e) {
      console.error("Failed to fetch calendar events:", e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const res = await fetch("/api/calendar");
        if (res.ok && !ignore) {
          const data = await res.json();
          if (Array.isArray(data)) {
            setEvents(data);
          }
        }
      } catch (e) {
        console.error("Failed to load calendar events:", e);
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, []);

  // Google Calendar 연동 상태 조회 및 OAuth 콜백 결과 처리
  useEffect(() => {
    let ignore = false;
    const googleSyncParam = searchParams.get("googleSync");
    const reasonParam = searchParams.get("reason");

    async function initGoogleSync() {
      try {
        const res = await fetch("/api/calendar/google/status");
        if (res.ok && !ignore) {
          const data = (await res.json()) as GoogleCalendarStatus;
          setGoogleStatus(data);
        }
      } catch (err) {
        console.warn("Google Calendar status check failed:", err);
      }

      if (googleSyncParam === "connected" && !ignore) {
        router.replace(pathname || "/calendar");
        setIsSyncingGoogle(true);
        try {
          const syncRes = await fetch("/api/calendar/google/sync", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ pushLocalToGoogle: false }),
          });
          const syncData = await syncRes.json();
          if (syncRes.ok && syncData.success && !ignore) {
            await fetchEvents();
            setGoogleStatus((prev) => ({
              ...(prev || {
                connected: true,
                calendarId: "primary",
                autoSync: true,
              }),
              connected: true,
              calendarId: syncData.calendarId || prev?.calendarId || "primary",
              lastSyncedAt: syncData.lastSyncedAt,
            }));
            toast.success(
              `Google 캘린더 연결 및 동기화 완료 (가져옴 ${syncData.pulled}건, 업데이트 ${syncData.updated}건${syncData.skipped > 0 ? `, 제외 ${syncData.skipped}건` : ""})`
            );
          } else if (!ignore) {
            toast.warning(
              syncData.error ||
                "Google 캘린더는 연결되었으나 초기 동기화에 실패했습니다."
            );
          }
        } catch {
          if (!ignore) {
            toast.warning("Google 캘린더 초기 동기화 중 오류가 발생했습니다.");
          }
        } finally {
          if (!ignore) setIsSyncingGoogle(false);
        }
      } else if (googleSyncParam === "error" && !ignore) {
        router.replace(pathname || "/calendar");
        const reasonMsgMap: Record<string, string> = {
          access_denied: "Google 캘린더 접근 권한 승인이 취소되었습니다.",
          invalid_state:
            "인증 보안 토큰이 만료되었습니다. 다시 시도해 주세요.",
          session_mismatch:
            "현재 로그인 계정과 인증 요청 계정이 일치하지 않습니다.",
          token_exchange_failed:
            "Google OAuth 토큰 발급에 실패했습니다. 리디렉션 URI 설정을 확인해 주세요.",
        };
        toast.error(
          (reasonParam && reasonMsgMap[reasonParam]) ||
            "Google 캘린더 연동에 실패했습니다."
        );
      }
    }

    initGoogleSync();
    return () => {
      ignore = true;
    };
  }, [searchParams, router, pathname, fetchEvents]);

  // iCloud Calendar 상태 조회 및 /calendar 로드 시 60초 스로틀 자동 동기화
  useEffect(() => {
    let ignore = false;
    async function initICloudSync() {
      try {
        const res = await fetch("/api/calendar/icloud/status");
        if (!res.ok || ignore) return;
        const data = (await res.json()) as ICloudCalendarStatus;
        setICloudStatus(data);

        if (!data.connected || !data.autoSync) return;
        const lastMs = data.lastSyncedAt ? new Date(data.lastSyncedAt).getTime() : 0;
        if (lastMs && Date.now() - lastMs < 60_000) return;

        setIsSyncingICloud(true);
        const syncRes = await fetch("/api/calendar/icloud/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pushLocalToICloud: false }),
        });
        const syncData = await syncRes.json().catch(() => ({}));
        if (syncRes.status === 401 && syncData.needsReconnect && !ignore) {
          setICloudStatus({
            connected: false,
            calendarUrl: "",
            selectedCalendars: [],
            autoSync: true,
            lastSyncedAt: null,
          });
          toast.warning("iCloud 캘린더 인증이 만료되었습니다. 다시 연결해 주세요.");
          return;
        }
        if (syncRes.ok && syncData.success && !ignore) {
          setICloudStatus((prev) =>
            prev
              ? {
                  ...prev,
                  lastSyncedAt: syncData.lastSyncedAt,
                  calendarUrl: syncData.calendarUrl || prev.calendarUrl,
                  calendarName: syncData.calendarName || prev.calendarName,
                  selectedCalendars: syncData.selectedCalendars || prev.selectedCalendars,
                }
              : prev
          );
          if (syncData.pulled || syncData.updated || syncData.deleted || syncData.pushed) {
            await fetchEvents();
          }
        }
      } catch (err) {
        console.warn("iCloud Calendar auto-sync warning:", err);
      } finally {
        if (!ignore) setIsSyncingICloud(false);
      }
    }

    initICloudSync();
    return () => {
      ignore = true;
    };
  }, [fetchEvents]);

  const handleSaveEvent = useCallback(
    async (eventData: Partial<CalendarEvent>) => {
      setSaveStatus("saving");
      try {
        if (eventData._id) {
          const res = await fetch("/api/calendar", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(eventData),
          });
          if (res.ok) {
            const updated = await res.json();
            setEvents((prev) =>
              prev.map((e) =>
                e._id === eventData._id
                  ? { ...e, ...eventData, ...updated.data }
                  : e
              )
            );
            if (updated.icloudWarning) {
              toast.warning(updated.icloudWarning);
            }
            setSavedTimeStr(formatNowTime());
            setSaveStatus("saved");
          } else {
            setSaveStatus("error");
          }
        } else {
          const res = await fetch("/api/calendar", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(eventData),
          });
          if (res.ok) {
            const created = await res.json();
            if (created.data) {
              setEvents((prev) => [...prev, created.data]);
            }
            if (created.icloudWarning) {
              toast.warning(created.icloudWarning);
            }
            setSavedTimeStr(formatNowTime());
            setSaveStatus("saved");
          } else {
            setSaveStatus("error");
          }
        }
      } catch (e) {
        console.error("Save event error:", e);
        setSaveStatus("error");
        fetchEvents();
      }
    },
    [fetchEvents]
  );

  const handleDeleteEvent = useCallback(
    async (id: string) => {
      setSaveStatus("saving");
      try {
        const res = await fetch(`/api/calendar?id=${id}`, { method: "DELETE" });
        if (res.ok) {
          const data = await res.json().catch(() => ({}));
          setEvents((prev) => prev.filter((e) => e._id !== id));
          if (data.icloudWarning) {
            toast.warning(data.icloudWarning);
          }
          setSavedTimeStr(formatNowTime());
          setSaveStatus("saved");
        } else {
          setSaveStatus("error");
        }
      } catch (e) {
        console.error("Delete event error:", e);
        setSaveStatus("error");
        fetchEvents();
      }
    },
    [fetchEvents]
  );

  return {
    events,
    setEvents,
    isLoading,
    saveStatus,
    savedTimeStr,
    googleStatus,
    setGoogleStatus,
    isSyncingGoogle,
    icloudStatus,
    setICloudStatus,
    isSyncingICloud,
    categoryPrefs,
    fetchEvents,
    handleSaveEvent,
    handleDeleteEvent,
  };
}
