"use client";

import React, { useEffect, useState } from "react";
import { RefreshCw, CheckCircle2, AlertCircle, ExternalLink, Unlink, Cloud } from "lucide-react";
import { SwitchToggle } from "../common/SwitchToggle";
import { useSettings } from "../SettingsContext";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import { ICloudCalendarModal } from "@/components/calendar/modals/ICloudCalendarModal";
import { CalendarDefaultCategoriesSection } from "./CalendarDefaultCategoriesSection";
import type {
  GoogleCalendarStatus,
  ICloudCalendarStatus,
} from "@/components/calendar/calendarTypes";

export function CalendarSettingsModule() {
  const { markSaved } = useSettings();
  const [status, setStatus] = useState<GoogleCalendarStatus | null>(null);
  const [icloudStatus, setICloudStatus] = useState<ICloudCalendarStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isICloudSyncing, setIsICloudSyncing] = useState(false);
  const [isICloudModalOpen, setIsICloudModalOpen] = useState(false);

  useEffect(() => {
    let ignore = false;
    async function init() {
      try {
        const [gRes, icRes] = await Promise.all([
          fetch("/api/calendar/google/status?withCalendars=true"),
          fetch("/api/calendar/icloud/status?withCalendars=true"),
        ]);
        if (gRes.ok && !ignore) {
          setStatus((await gRes.json()) as GoogleCalendarStatus);
        }
        if (icRes.ok && !ignore) {
          setICloudStatus((await icRes.json()) as ICloudCalendarStatus);
        }
      } catch (err) {
        console.warn("Failed to load calendar settings:", err);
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
        setStatus((prev) => (prev ? { ...prev, lastSyncedAt: data.lastSyncedAt } : prev));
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

  const handleToggleICloudAutoSync = async (checked: boolean) => {
    try {
      const res = await fetch("/api/calendar/icloud/status", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ autoSync: checked }),
      });
      if (res.ok) {
        setICloudStatus((prev) => (prev ? { ...prev, autoSync: checked } : prev));
        markSaved();
        toast.success("iCloud 캘린더 자동 동기화 설정이 변경되었습니다.");
      }
    } catch {
      toast.error("설정 변경에 실패했습니다.");
    }
  };

  const handleICloudSyncNow = async () => {
    setIsICloudSyncing(true);
    try {
      const res = await fetch("/api/calendar/icloud/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pushLocalToICloud: false }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401 && data.needsReconnect) {
        toast.warning(data.error || "iCloud 인증이 만료되었습니다. 다시 연결해 주세요.");
        setICloudStatus({
          connected: false,
          calendarUrl: "",
          selectedCalendars: [],
          autoSync: true,
          lastSyncedAt: null,
        });
        return;
      }
      if (res.ok && data.success) {
        setICloudStatus((prev) =>
          prev
            ? {
                ...prev,
                lastSyncedAt: data.lastSyncedAt,
                calendarUrl: data.calendarUrl || prev.calendarUrl,
                calendarName: data.calendarName || prev.calendarName,
                selectedCalendars: data.selectedCalendars || prev.selectedCalendars,
              }
            : prev,
        );
        markSaved();
        toast.success(
          `iCloud 동기화 완료 (가져옴 ${data.pulled}건, 수정 ${data.updated}건, 내보냄 ${data.pushed}건, 삭제 ${data.deleted}건${data.skipped > 0 ? `, 제외 ${data.skipped}건` : ""})`,
        );
      } else {
        toast.error(data.error || "iCloud 동기화에 실패했습니다.");
      }
    } catch {
      toast.error("iCloud 동기화 중 오류가 발생했습니다.");
    } finally {
      setIsICloudSyncing(false);
    }
  };

  const handleDisconnectICloud = async () => {
    const ok = await alertModal.confirm(
      "iCloud 캘린더 연동을 해제하시겠습니까? 이미 동기화된 일정은 다온큐에 유지됩니다.",
      "iCloud 캘린더 연동 해제",
    );
    if (!ok) return;

    try {
      const res = await fetch("/api/calendar/icloud/status", { method: "DELETE" });
      if (res.ok) {
        setICloudStatus({
          connected: false,
          calendarUrl: "",
          selectedCalendars: [],
          autoSync: true,
          lastSyncedAt: null,
        });
        toast.info("iCloud 캘린더 연동이 해제되었습니다.");
      }
    } catch {
      toast.error("연동 해제 중 오류가 발생했습니다.");
    }
  };

  return (
    <div className="w-full space-y-10">
      {/* Google 캘린더 섹션 */}
      <div className="w-full divide-y divide-outline-variant">
        <section className="pb-6 flex items-start justify-between gap-4">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="ui-section-title text-on-surface">Google 캘린더 연동</h2>
              {!isLoading && (
                <span className="inline-flex items-center gap-1 ui-caption text-on-surface-variant">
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
            <p className="ui-caption text-on-surface-variant">
              Google 계정을 연결하면 일정을 양방향으로 동기화합니다.
            </p>
          </div>

          {!status?.connected ? (
            <a
              href="/api/calendar/google/connect?returnTo=/settings/calendar"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-md bg-primary hover:opacity-90 text-on-primary ui-button shrink-0"
            >
              <ExternalLink size={13} />
              <span>Google 연결</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={handleDisconnect}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-outline-variant text-xs font-medium text-destructive hover:bg-destructive/10 cursor-pointer transition-colors shrink-0"
            >
              <Unlink size={13} />
              <span>연동 해제</span>
            </button>
          )}
        </section>

        {status?.connected && (
          <>
            <section className="py-5 flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <p className="ui-card-title text-on-surface">일정 변경 시 자동 반영</p>
                <p className="ui-caption text-on-surface-variant">
                  다온큐에서 일정을 만들거나 수정·삭제하면 Google 캘린더에도 바로 반영합니다.
                </p>
              </div>
              <SwitchToggle
                ariaLabel="Google 일정 변경 시 자동 반영"
                checked={status.autoSync}
                onChange={handleToggleAutoSync}
              />
            </section>

            <section className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="ui-card-title text-on-surface">대상 캘린더</p>
                <p className="ui-caption text-on-surface-variant">
                  동기화할 Google 캘린더를 선택합니다.
                </p>
              </div>
              <select
                value={status.calendarId || "primary"}
                onChange={(e) => handleChangeCalendarId(e.target.value)}
                aria-label="대상 Google 캘린더"
                className="px-2.5 py-1.5 rounded-md bg-surface-container-lowest border border-outline-variant text-xs text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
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
            </section>

            <section className="pt-5 flex items-center justify-between gap-4">
              <p className="ui-caption text-on-surface-variant tabular-nums">
                {status.lastSyncedAt
                  ? `최근 동기화: ${new Date(status.lastSyncedAt).toLocaleString("ko-KR")}`
                  : "아직 동기화 기록이 없습니다."}
              </p>
              <button
                type="button"
                onClick={handleSyncNow}
                disabled={isSyncing}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-primary hover:opacity-90 text-on-primary ui-button cursor-pointer transition-opacity disabled:opacity-60 shrink-0"
              >
                <RefreshCw size={13} className={isSyncing ? "animate-spin" : ""} />
                <span>{isSyncing ? "동기화 중..." : "지금 동기화"}</span>
              </button>
            </section>
          </>
        )}
      </div>

      {/* Apple (iCloud) 캘린더 섹션 */}
      <div className="w-full divide-y divide-outline-variant pt-4 border-t border-outline-variant">
        <section className="pb-6 flex items-start justify-between gap-4">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="ui-section-title text-on-surface">Apple (iCloud) 캘린더 연동</h2>
              {!isLoading && (
                <span className="inline-flex items-center gap-1 ui-caption text-on-surface-variant">
                  {icloudStatus?.connected ? (
                    <>
                      <CheckCircle2 size={13} className="text-emerald-500" />
                      <span className="text-on-surface">{icloudStatus.appleId || "연결됨"}</span>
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
            <p className="ui-caption text-on-surface-variant">
              아이폰 iCloud 캘린더 여러 개를 Apple 색상 그대로 동시에 양방향 동기화합니다.
            </p>
          </div>

          {!icloudStatus?.connected ? (
            <button
              type="button"
              onClick={() => setIsICloudModalOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-md bg-primary hover:opacity-90 text-on-primary ui-button cursor-pointer shrink-0"
            >
              <Cloud size={13} />
              <span>iCloud 연결</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleDisconnectICloud}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-outline-variant text-xs font-medium text-destructive hover:bg-destructive/10 cursor-pointer transition-colors shrink-0"
            >
              <Unlink size={13} />
              <span>연동 해제</span>
            </button>
          )}
        </section>

        {icloudStatus?.connected && (
          <>
            <section className="py-5 flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <p className="ui-card-title text-on-surface">일정 변경 시 자동 반영</p>
                <p className="ui-caption text-on-surface-variant">
                  다온큐에서 일정을 만들거나 수정·삭제하면 iCloud 캘린더에도 바로 반영합니다.
                </p>
              </div>
              <SwitchToggle
                ariaLabel="iCloud 일정 변경 시 자동 반영"
                checked={icloudStatus.autoSync}
                onChange={handleToggleICloudAutoSync}
              />
            </section>

            <section className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <p className="ui-card-title text-on-surface">선택된 캘린더</p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(icloudStatus.selectedCalendars || []).length === 0 ? (
                    <span className="ui-caption text-on-surface-variant">
                      {icloudStatus.calendarName || "기본 캘린더"}
                    </span>
                  ) : (
                    icloudStatus.selectedCalendars?.map((cal) => (
                      <span
                        key={cal.url}
                        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-outline-variant bg-surface-container-low text-[11px] text-on-surface"
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: cal.color || "#4f46e5" }}
                        />
                        <span>{cal.name}</span>
                        {cal.url === icloudStatus.calendarUrl && (
                          <span className="text-primary font-medium">기본</span>
                        )}
                      </span>
                    ))
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsICloudModalOpen(true)}
                className="px-3 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-xs font-medium text-on-surface cursor-pointer shrink-0"
              >
                캘린더 관리
              </button>
            </section>

            <section className="pt-5 flex items-center justify-between gap-4">
              <p className="ui-caption text-on-surface-variant tabular-nums">
                {icloudStatus.lastSyncedAt
                  ? `최근 동기화: ${new Date(icloudStatus.lastSyncedAt).toLocaleString("ko-KR")}`
                  : "아직 동기화 기록이 없습니다."}
              </p>
              <button
                type="button"
                onClick={handleICloudSyncNow}
                disabled={isICloudSyncing}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-primary hover:opacity-90 text-on-primary ui-button cursor-pointer transition-opacity disabled:opacity-60 shrink-0"
              >
                <RefreshCw size={13} className={isICloudSyncing ? "animate-spin" : ""} />
                <span>{isICloudSyncing ? "동기화 중..." : "지금 동기화"}</span>
              </button>
            </section>
          </>
        )}
      </div>

      <CalendarDefaultCategoriesSection icloudStatus={icloudStatus} onSaved={markSaved} />

      <ICloudCalendarModal
        isOpen={isICloudModalOpen}
        onClose={() => setIsICloudModalOpen(false)}
        status={icloudStatus}
        onStatusChange={(next) => {
          setICloudStatus(next);
          markSaved();
        }}
        onSyncComplete={() => {
          markSaved();
        }}
      />
    </div>
  );
}
