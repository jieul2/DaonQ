"use client";

import React, { useEffect, useState } from "react";
import { X, CheckCircle2, AlertCircle, Cloud } from "lucide-react";
import type { ICloudCalendarListItem, ICloudCalendarStatus } from "../calendarTypes";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import { ICloudConnectForm } from "./icloud/ICloudConnectForm";
import { ICloudConnectedPanel } from "./icloud/ICloudConnectedPanel";

interface ICloudCalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
  status: ICloudCalendarStatus | null;
  onStatusChange: (nextStatus: ICloudCalendarStatus | null) => void;
  onSyncComplete: () => Promise<void> | void;
}

export function ICloudCalendarModal({
  isOpen,
  onClose,
  status,
  onStatusChange,
  onSyncComplete,
}: ICloudCalendarModalProps) {
  const [detailedStatus, setDetailedStatus] = useState<
    (ICloudCalendarStatus & { needsReconnect?: boolean }) | null
  >(status);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isSavingPref, setIsSavingPref] = useState(false);
  const [isReconnectingMode, setIsReconnectingMode] = useState(false);

  const [appleId, setAppleId] = useState("");
  const [appPassword, setAppPassword] = useState("");
  const [connectError, setConnectError] = useState("");
  const [pushLocalToICloud, setPushLocalToICloud] = useState(false);
  const [removeImportedOnDisconnect, setRemoveImportedOnDisconnect] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    let ignore = false;

    async function loadDetails() {
      setIsLoadingDetails(true);
      try {
        const res = await fetch("/api/calendar/icloud/status?withCalendars=true", {
          cache: "no-store",
        });
        if (res.ok && !ignore) {
          const data = await res.json();
          setDetailedStatus(data);
          onStatusChange(data);
          if (data.needsReconnect) {
            toast.warning("iCloud 인증이 만료되었습니다. 다시 연결해 주세요.");
          }
        }
      } catch (err) {
        console.warn("iCloud Calendar status load failed:", err);
      } finally {
        if (!ignore) setIsLoadingDetails(false);
      }
    }

    loadDetails();
    return () => {
      ignore = true;
    };
  }, [isOpen, onStatusChange]);

  if (!isOpen) return null;

  const isConnected = Boolean(detailedStatus?.connected) && !isReconnectingMode;
  const calendars: ICloudCalendarListItem[] = detailedStatus?.calendars || [];
  const selectedUrls = new Set(
    (detailedStatus?.selectedCalendars || []).map((c) => c.url),
  );
  const defaultCalUrl =
    detailedStatus?.calendarUrl ||
    detailedStatus?.selectedCalendars?.[0]?.url ||
    calendars[0]?.url ||
    "";

  const resetDisconnected = (message: string) => {
    toast.warning(message);
    const reset: ICloudCalendarStatus = {
      connected: false,
      calendarUrl: "",
      autoSync: true,
      selectedCalendars: [],
      lastSyncedAt: null,
    };
    setDetailedStatus(reset);
    onStatusChange(reset);
  };

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    const idTrim = appleId.trim();
    const pwTrim = appPassword.trim();
    if (!idTrim || !pwTrim) {
      setConnectError("Apple ID와 앱 전용 암호를 모두 입력해 주세요.");
      return;
    }

    setIsConnecting(true);
    setConnectError("");
    try {
      const res = await fetch("/api/calendar/icloud/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appleId: idTrim, appPassword: pwTrim }),
      });
      // Immediately clear password from component state
      setAppPassword("");
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setConnectError(data.error || "iCloud 캘린더 연결에 실패했습니다.");
        return;
      }

      const nextStatus: ICloudCalendarStatus = {
        connected: true,
        appleId: data.appleId,
        calendarUrl: data.calendarUrl,
        calendarName: data.calendarName,
        selectedCalendars: data.selectedCalendars || [],
        autoSync: true,
        lastSyncedAt: null,
        calendars: data.calendars || [],
      };
      setDetailedStatus(nextStatus);
      onStatusChange(nextStatus);
      setIsReconnectingMode(false);
      toast.success("iCloud 캘린더가 연결되었습니다.");
    } catch {
      setAppPassword("");
      setConnectError("네트워크 오류로 연결하지 못했습니다.");
    } finally {
      setIsConnecting(false);
    }
  };

  const handleUpdatePref = async (patch: {
    calendarUrl?: string;
    selectedCalendarUrls?: string[];
    autoSync?: boolean;
  }) => {
    setIsSavingPref(true);
    try {
      const res = await fetch("/api/calendar/icloud/status", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401 && data.needsReconnect) {
        resetDisconnected(data.error || "iCloud 인증이 만료되었습니다. 다시 연결해 주세요.");
        return;
      }
      if (!res.ok || !data.success) {
        toast.error(data.error || "설정 저장에 실패했습니다.");
        return;
      }
      const nextStatus: ICloudCalendarStatus = {
        ...(detailedStatus || { connected: true, calendarUrl: "", autoSync: true }),
        connected: true,
        appleId: data.appleId ?? detailedStatus?.appleId,
        calendarUrl: data.calendarUrl,
        calendarName: data.calendarName,
        selectedCalendars: data.selectedCalendars || [],
        autoSync: data.autoSync,
        lastSyncedAt: data.lastSyncedAt,
      };
      setDetailedStatus(nextStatus);
      onStatusChange(nextStatus);
      toast.success("iCloud 캘린더 설정을 저장했습니다.");
    } catch {
      toast.error("설정 저장 중 오류가 발생했습니다.");
    } finally {
      setIsSavingPref(false);
    }
  };

  const handleToggleCalendar = (calUrl: string) => {
    const current = Array.from(selectedUrls);
    let next: string[];
    if (selectedUrls.has(calUrl)) {
      if (current.length <= 1) {
        toast.warning("최소 1개 이상의 캘린더가 선택되어 있어야 합니다.");
        return;
      }
      next = current.filter((u) => u !== calUrl);
    } else {
      next = [...current, calUrl];
    }
    void handleUpdatePref({
      selectedCalendarUrls: next,
      calendarUrl: next.includes(defaultCalUrl) ? defaultCalUrl : next[0],
    });
  };

  const handleManualSync = async () => {
    setIsSyncing(true);
    try {
      const res = await fetch("/api/calendar/icloud/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          calendarUrl: defaultCalUrl || undefined,
          selectedCalendarUrls:
            selectedUrls.size > 0 ? Array.from(selectedUrls) : undefined,
          pushLocalToICloud,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 401 && data.needsReconnect) {
        resetDisconnected(data.error || "iCloud 인증이 만료되었습니다. 다시 연결해 주세요.");
        return;
      }

      if (!res.ok || !data.success) {
        toast.error(data.error || "iCloud 캘린더 동기화에 실패했습니다.");
        return;
      }

      const nextStatus: ICloudCalendarStatus = {
        ...(detailedStatus || { connected: true, calendarUrl: defaultCalUrl, autoSync: true }),
        connected: true,
        calendarUrl: data.calendarUrl || defaultCalUrl,
        calendarName: data.calendarName || detailedStatus?.calendarName,
        selectedCalendars: data.selectedCalendars || detailedStatus?.selectedCalendars,
        lastSyncedAt: data.lastSyncedAt,
      };
      setDetailedStatus(nextStatus);
      onStatusChange(nextStatus);
      await onSyncComplete();
      toast.success(
        `iCloud 동기화 완료 (가져옴 ${data.pulled}건, 수정 ${data.updated}건, 내보냄 ${data.pushed}건, 삭제 ${data.deleted}건${data.skipped > 0 ? `, 제외 ${data.skipped}건` : ""})`,
      );
    } catch {
      toast.error("iCloud 캘린더 동기화 중 오류가 발생했습니다.");
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDisconnect = async () => {
    const ok = await alertModal.confirm(
      removeImportedOnDisconnect
        ? "iCloud 캘린더 연동을 해제하고 가져온 iCloud 일정도 함께 삭제하시겠습니까?"
        : "iCloud 캘린더 연동을 해제하시겠습니까? 이미 가져온 일정은 다온큐에 유지됩니다.",
      "iCloud 캘린더 연동 해제",
    );
    if (!ok) return;

    setIsSavingPref(true);
    try {
      const res = await fetch(
        `/api/calendar/icloud/status?removeImported=${removeImportedOnDisconnect ? "true" : "false"}`,
        { method: "DELETE" },
      );
      if (res.ok) {
        const nextStatus: ICloudCalendarStatus = {
          connected: false,
          calendarUrl: "",
          selectedCalendars: [],
          autoSync: true,
          lastSyncedAt: null,
        };
        setDetailedStatus(nextStatus);
        onStatusChange(nextStatus);
        if (removeImportedOnDisconnect) {
          await onSyncComplete();
        }
        toast.info("iCloud 캘린더 연동을 해제했습니다.");
      }
    } catch {
      toast.error("연동 해제 중 오류가 발생했습니다.");
    } finally {
      setIsSavingPref(false);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
    >
      <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-5 w-full max-w-md max-h-[90vh] overflow-y-auto space-y-4 text-on-surface">
        <div className="flex items-center justify-between border-b border-outline-variant pb-3">
          <div className="flex items-center gap-2">
            <Cloud size={17} className="text-primary" />
            <h3 className="ui-section-title text-on-surface">Apple (iCloud) 캘린더 연동</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1.5 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 pb-2 border-b border-outline-variant/60">
          <div className="flex items-center gap-1.5 min-w-0">
            {isConnected ? (
              <CheckCircle2 size={15} className="text-emerald-500 shrink-0" />
            ) : (
              <AlertCircle size={15} className="text-amber-500 shrink-0" />
            )}
            <span className="text-xs font-medium text-on-surface">
              {isConnected ? "연결됨" : "연결되지 않음"}
            </span>
          </div>
          {isConnected && detailedStatus?.appleId && (
            <span className="ui-caption truncate max-w-[200px]">
              {detailedStatus.appleId}
            </span>
          )}
        </div>

        {!isConnected ? (
          <ICloudConnectForm
            appleId={appleId}
            appPassword={appPassword}
            connectError={connectError}
            isConnecting={isConnecting}
            isReconnectingMode={isReconnectingMode}
            onAppleIdChange={setAppleId}
            onAppPasswordChange={setAppPassword}
            onSubmit={handleConnect}
            onCancelReconnect={() => {
              setIsReconnectingMode(false);
              setConnectError("");
              setAppPassword("");
            }}
          />
        ) : (
          <ICloudConnectedPanel
            detailedStatus={detailedStatus}
            calendars={calendars}
            selectedUrls={selectedUrls}
            defaultCalUrl={defaultCalUrl}
            isLoadingDetails={isLoadingDetails}
            isSavingPref={isSavingPref}
            isSyncing={isSyncing}
            pushLocalToICloud={pushLocalToICloud}
            removeImportedOnDisconnect={removeImportedOnDisconnect}
            onToggleCalendar={handleToggleCalendar}
            onSetDefaultCalendar={(calUrl) => void handleUpdatePref({ calendarUrl: calUrl })}
            onToggleAutoSync={(checked) => void handleUpdatePref({ autoSync: checked })}
            onTogglePushLocal={setPushLocalToICloud}
            onToggleRemoveImported={setRemoveImportedOnDisconnect}
            onManualSync={() => void handleManualSync()}
            onStartReconnect={() => {
              setAppleId(detailedStatus?.appleId || "");
              setAppPassword("");
              setConnectError("");
              setIsReconnectingMode(true);
            }}
            onDisconnect={() => void handleDisconnect()}
          />
        )}
      </div>
    </div>
  );
}
