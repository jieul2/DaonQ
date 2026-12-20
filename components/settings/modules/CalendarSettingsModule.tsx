"use client";

import React, { useEffect, useState } from "react";
import { Calendar, RefreshCw, CheckCircle2, AlertCircle, ExternalLink, Unlink } from "lucide-react";
import { SwitchToggle } from "../common/SwitchToggle";
import { useSettings } from "../SettingsContext";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import type { GoogleCalendarStatus } from "@/components/calendar/calendarTypes";

export function CalendarSettingsModule() {
  const { markSaved } = useSettings();
  const [status, setStatus] = useState<GoogleCalendarStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    let ignore = false;
    async function init() {
      try {
        const res = await fetch("/api/calendar/google/status?withCalendars=true");
        if (res.ok && !ignore) {
          const data = (await res.json()) as GoogleCalendarStatus;
          setStatus(data);
        }
      } catch (err) {
        console.warn("Failed to load Google Calendar settings:", err);
      } finally {
        if (!ignore) setIsLoading(false);
      }

      if (!ignore && typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        const googleSync = params.get("googleSync");
        if (googleSync === "connected") {
          toast.success("Google 캘린더가 연결되었습니다.");
          window.history.replaceState({}, "", window.location.pathname);
        } else if (googleSync === "error") {
          toast.error("Google 캘린더 연동에 실패했습니다.");
          window.history.replaceState({}, "", window.location.pathname);
        }
      }
    }

    init();
    return () => {
      ignore = true;
    };
  }, []);

  const handleToggleAutoSync = async (checked: boolean) => {
    try {
      const res = await fetch("/api/calendar/google/status", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ autoSync: checked }),
      });
      if (res.ok) {
        setStatus((prev) => (prev ? { ...prev, autoSync: checked } : prev));
        markSaved();
        toast.success("Google 캘린더 자동 동기화 설정이 변경되었습니다.");
      }
    } catch {
      toast.error("설정 변경에 실패했습니다.");
    }
  };

  const handleChangeCalendarId = async (calendarId: string) => {
    try {
      const res = await fetch("/api/calendar/google/status", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ calendarId }),
      });
      if (res.ok) {
        setStatus((prev) => (prev ? { ...prev, calendarId } : prev));
        markSaved();
        toast.success("대상 Google 캘린더가 변경되었습니다.");
      }
    } catch {
      toast.error("대상 캘린더 변경에 실패했습니다.");
    }
  };

  const handleSyncNow = async () => {
    setIsSyncing(true);
    try {
      const res = await fetch("/api/calendar/google/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pushLocalToGoogle: true }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setStatus((prev) =>
          prev ? { ...prev, lastSyncedAt: data.lastSyncedAt } : prev,
        );
        markSaved();
        toast.success(
          `동기화 완료 (가져옴 ${data.pulled}건, 업데이트 ${data.updated}건, 내보냄 ${data.pushed}건${data.skipped > 0 ? `, 제외 ${data.skipped}건` : ""})`,
        );
      } else {
        toast.error(data.error || "동기화에 실패했습니다.");
      }
    } catch {
      toast.error("동기화 중 오류가 발생했습니다.");
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDisconnect = async () => {
    const ok = await alertModal.confirm(
      "Google 캘린더 연동을 해제하시겠습니까? 이미 동기화된 일정은 다온큐에 유지됩니다.",
      "Google 캘린더 연동 해제",
    );
    if (!ok) return;

    try {
      const res = await fetch("/api/calendar/google/status", { method: "DELETE" });
      if (res.ok) {
        setStatus({
          connected: false,
          calendarId: "primary",
          autoSync: true,
          lastSyncedAt: null,
        });
        toast.info("Google 캘린더 연동이 해제되었습니다.");
      }
    } catch {
      toast.error("연동 해제 중 오류가 발생했습니다.");
    }
  };

  return (
    <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-4 space-y-3">
      <div className="flex items-center justify-between border-b border-outline-variant pb-2.5">
        <div className="flex items-center gap-1.5">
          <Calendar size={15} className="text-primary" />
          <h2 className="ui-card-title text-on-surface">Google 캘린더 연동 설정</h2>
        </div>
        {!isLoading && (
          <span className="inline-flex items-center gap-1.5 ui-caption font-medium">
            {status?.connected ? (
              <>
                <CheckCircle2 size={13} className="text-emerald-500" />
                <span className="text-on-surface">{status.googleEmail || "연결됨"}</span>
              </>
            ) : (
              <>
                <AlertCircle size={13} className="text-amber-500" />
                <span>미연동</span>
              </>
            )}
          </span>
        )}
      </div>

      {!status?.connected ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-md bg-surface-container-low border border-outline-variant">
          <div>
            <p className="ui-card-title text-on-surface">Google 캘린더 연결</p>
            <p className="ui-caption text-on-surface-variant font-light">
              Google 계정을 연결하면 일정을 양방향으로 동기화합니다.
            </p>
          </div>
          <a
            href="/api/calendar/google/connect?returnTo=/settings/calendar"
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md bg-primary hover:opacity-90 text-on-primary ui-button shrink-0"
          >
            <ExternalLink size={14} />
            <span>Google 연결</span>
          </a>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between p-2.5 rounded-md bg-surface-container-low border border-outline-variant">
            <div>
              <p className="ui-card-title text-on-surface">일정 변경 시 Google 자동 반영</p>
              <p className="ui-caption text-on-surface-variant font-light">
                다온큐에서 일정 생성·수정·이동·삭제 시 Google 캘린더에도 즉시 반영합니다.
              </p>
            </div>
            <SwitchToggle
              checked={status.autoSync}
              onChange={handleToggleAutoSync}
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-md bg-surface-container-low border border-outline-variant">
            <div>
              <p className="ui-card-title text-on-surface">대상 캘린더</p>
              <p className="ui-caption text-on-surface-variant font-light">
                동기화할 Google 캘린더를 선택합니다.
              </p>
            </div>
            <select
              value={status.calendarId || "primary"}
              onChange={(e) => handleChangeCalendarId(e.target.value)}
              className="px-2.5 py-1.5 rounded-md bg-surface-container-lowest border border-outline-variant text-xs text-on-surface focus:outline-none focus:border-primary"
            >
              {(status.calendars || []).length === 0 ? (
                <option value={status.calendarId || "primary"}>
                  {status.calendarId === "primary" ? "기본 캘린더 (primary)" : status.calendarId}
                </option>
              ) : (
                status.calendars?.map((cal) => (
                  <option key={cal.id} value={cal.id}>
                    {cal.summary}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={handleDisconnect}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-outline-variant text-xs font-medium text-destructive hover:bg-destructive/10 cursor-pointer transition-colors"
            >
              <Unlink size={13} />
              <span>연동 해제</span>
            </button>
            <button
              type="button"
              onClick={handleSyncNow}
              disabled={isSyncing}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-primary hover:opacity-90 text-on-primary ui-button cursor-pointer transition-opacity disabled:opacity-60"
            >
              <RefreshCw size={13} className={isSyncing ? "animate-spin" : ""} />
              <span>{isSyncing ? "동기화 중..." : "지금 동기화"}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
