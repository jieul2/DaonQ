"use client";

import React, { useEffect, useState } from "react";
import {
  X,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Unlink,
  ExternalLink,
  Calendar as CalendarIcon,
  Info,
} from "lucide-react";
import { GoogleCalendarStatus } from "../calendarTypes";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";

interface GoogleCalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
  status: GoogleCalendarStatus | null;
  onStatusChange: (nextStatus: GoogleCalendarStatus | null) => void;
  onSyncComplete: () => Promise<void> | void;
}

export function GoogleCalendarModal({
  isOpen,
  onClose,
  status,
  onStatusChange,
  onSyncComplete,
}: GoogleCalendarModalProps) {
  const [detailedStatus, setDetailedStatus] = useState<
    (GoogleCalendarStatus & { needsReconnect?: boolean }) | null
  >(status);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isSavingPref, setIsSavingPref] = useState(false);
  const [pushLocalToGoogle, setPushLocalToGoogle] = useState(true);
  const [removeImportedOnDisconnect, setRemoveImportedOnDisconnect] = useState(false);
  const [showSetupGuide, setShowSetupGuide] = useState(false);

  const callbackUrlHint =
    typeof window !== "undefined"
      ? `${window.location.origin}/api/calendar/google/callback`
      : "/api/calendar/google/callback";

  useEffect(() => {
    if (!isOpen) return;
    let ignore = false;

    async function loadDetails() {
      setIsLoadingDetails(true);
      try {
        const res = await fetch("/api/calendar/google/status?withCalendars=true");
        if (res.ok && !ignore) {
          const data = await res.json();
          setDetailedStatus(data);
          onStatusChange(data);
        }
      } catch (err) {
        console.warn("Google Calendar status load failed:", err);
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

  const isConnected = Boolean(detailedStatus?.connected);
  const calendars = detailedStatus?.calendars || [];
  const selectedCalId = detailedStatus?.calendarId || "primary";

  const handleManualSync = async () => {
    setIsSyncing(true);
    try {
      const res = await fetch("/api/calendar/google/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          calendarId: selectedCalId,
          pushLocalToGoogle,
        }),
      });
      const data = await res.json();

      if (res.status === 401 && data.needsReconnect) {
        toast.warning("Google 인증이 만료되었습니다. 다시 연결해 주세요.");
        setDetailedStatus((prev) => (prev ? { ...prev, connected: false, needsReconnect: true } : prev));
        onStatusChange(null);
        return;
      }

      if (!res.ok || !data.success) {
        toast.error(data.error || "Google 캘린더 동기화에 실패했습니다.");
        return;
      }

      const nextStatus: GoogleCalendarStatus = {
        ...(detailedStatus || { connected: true, calendarId: selectedCalId, autoSync: true }),
        connected: true,
        calendarId: data.calendarId || selectedCalId,
        lastSyncedAt: data.lastSyncedAt,
      };
      setDetailedStatus(nextStatus);
      onStatusChange(nextStatus);
      await onSyncComplete();
      toast.success(
        `동기화 완료 (가져옴 ${data.pulled}건, 업데이트 ${data.updated}건, 내보냄 ${data.pushed}건, 삭제 ${data.deleted}건${data.skipped > 0 ? `, 제외 ${data.skipped}건` : ""})`,
      );
    } catch {
      toast.error("Google 캘린더 동기화 중 오류가 발생했습니다.");
    } finally {
      setIsSyncing(false);
    }
  };

  const handleUpdatePref = async (patch: { calendarId?: string; autoSync?: boolean }) => {
    setIsSavingPref(true);
    try {
      const res = await fetch("/api/calendar/google/status", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const nextStatus: GoogleCalendarStatus = {
          ...(detailedStatus || { connected: true, calendarId: "primary", autoSync: true }),
          calendarId: data.calendarId,
          autoSync: data.autoSync,
          lastSyncedAt: data.lastSyncedAt,
        };
        setDetailedStatus(nextStatus);
        onStatusChange(nextStatus);
        toast.success("Google 캘린더 설정이 저장되었습니다.");
      }
    } catch {
      toast.error("설정 저장 중 오류가 발생했습니다.");
    } finally {
      setIsSavingPref(false);
    }
  };

  const handleDisconnect = async () => {
    const ok = await alertModal.confirm(
      removeImportedOnDisconnect
        ? "Google 캘린더 연동을 해제하고 가져온 Google 일정도 함께 삭제하시겠습니까?"
        : "Google 캘린더 연동을 해제하시겠습니까? 이미 가져온 일정은 다온큐에 유지됩니다.",
      "Google 캘린더 연동 해제",
    );
    if (!ok) return;

    setIsSavingPref(true);
    try {
      const res = await fetch(
        `/api/calendar/google/status?removeImported=${removeImportedOnDisconnect ? "true" : "false"}`,
        { method: "DELETE" },
      );
      if (res.ok) {
        const nextStatus: GoogleCalendarStatus = {
          connected: false,
          calendarId: "primary",
          autoSync: true,
          lastSyncedAt: null,
        };
        setDetailedStatus(nextStatus);
        onStatusChange(nextStatus);
        if (removeImportedOnDisconnect) {
          await onSyncComplete();
        }
        toast.info("Google 캘린더 연동이 해제되었습니다.");
      }
    } catch {
      toast.error("연동 해제 중 오류가 발생했습니다.");
    } finally {
      setIsSavingPref(false);
    }
  };

  const formatSyncedTime = (iso?: string | null) => {
    if (!iso) return "동기화 이력 없음";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "동기화 이력 없음";
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 w-full max-w-md shadow-md space-y-4 text-on-surface">
        {/* 모달 헤더 */}
        <div className="flex items-center justify-between border-b border-outline-variant pb-3">
          <div className="flex items-center gap-2">
            <CalendarIcon size={18} className="text-primary" />
            <h3 className="ui-section-title text-on-surface">Google 캘린더 연동</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container cursor-pointer transition-colors"
            title="닫기"
          >
            <X size={17} />
          </button>
        </div>

        {/* 연결 상태 카드 */}
        <div className="p-3.5 rounded-lg bg-surface-container-low border border-outline-variant space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {isConnected ? (
                <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
              ) : (
                <AlertCircle size={16} className="text-amber-500 shrink-0" />
              )}
              <span className="ui-card-title text-on-surface truncate">
                {isConnected ? "연결됨" : "연결되지 않음"}
              </span>
            </div>
            {isConnected && detailedStatus?.googleEmail && (
              <span className="ui-caption font-mono truncate max-w-[200px]">
                {detailedStatus.googleEmail}
              </span>
            )}
          </div>
          <p className="ui-caption leading-relaxed">
            {isConnected
              ? "다온큐 캘린더의 일정 생성·수정·드래그 이동·삭제가 Google 캘린더와 연동됩니다."
              : "Google 계정을 연결하면 내 Google 캘린더 일정을 가져오고, 다온큐에서 만든 일정도 Google에 함께 반영할 수 있습니다."}
          </p>
        </div>

        {!isConnected ? (
          <div className="space-y-3">
            <a
              href="/api/calendar/google/connect?returnTo=/calendar"
              className="w-full py-2.5 px-4 rounded-lg bg-primary hover:opacity-90 text-on-primary ui-button flex items-center justify-center gap-2 cursor-pointer transition-opacity"
            >
              <ExternalLink size={15} />
              <span>Google 캘린더 연결하기</span>
            </a>

            <button
              type="button"
              onClick={() => setShowSetupGuide((v) => !v)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-outline-variant bg-surface-container-low hover:bg-surface-container text-xs text-on-surface-variant cursor-pointer transition-colors"
            >
              <span className="flex items-center gap-1.5 font-medium">
                <Info size={13} className="text-primary" />
                <span>Google Cloud OAuth 리디렉션 URI 안내</span>
              </span>
              <span>{showSetupGuide ? "접기" : "보기"}</span>
            </button>

            {showSetupGuide && (
              <div className="p-3 rounded-lg bg-surface-container border border-outline-variant space-y-1.5 text-xs text-on-surface-variant">
                <p>
                  Google Cloud Console에서 <strong>Google Calendar API</strong>를 활성화하고,
                  OAuth 2.0 클라이언트 승인된 리디렉션 URI에 아래 주소를 추가하세요.
                </p>
                <code className="block px-2.5 py-1.5 rounded bg-surface-container-lowest border border-outline-variant font-mono text-[11px] text-on-surface break-all select-all">
                  {callbackUrlHint}
                </code>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3.5">
            {/* 대상 Google 캘린더 선택 */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-on-surface">
                동기화할 Google 캘린더
              </label>
              <select
                value={selectedCalId}
                disabled={isLoadingDetails || isSavingPref || isSyncing}
                onChange={(e) => handleUpdatePref({ calendarId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-surface-container-low border border-outline-variant text-sm text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus:border-primary"
              >
                {calendars.length === 0 ? (
                  <option value={selectedCalId}>
                    {selectedCalId === "primary" ? "기본 캘린더 (primary)" : selectedCalId}
                  </option>
                ) : (
                  calendars.map((cal) => (
                    <option key={cal.id} value={cal.id}>
                      {cal.summary}
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* 실시간 양방향 자동 반영 토글 */}
            <label className="flex items-center justify-between p-3 rounded-lg bg-surface-container-low border border-outline-variant cursor-pointer">
              <div className="space-y-0.5 pr-3">
                <span className="block text-xs font-semibold text-on-surface">
                  일정 변경 시 Google 자동 반영
                </span>
                <span className="block ui-caption">
                  다온큐에서 생성·수정·이동·삭제 시 Google 캘린더에도 즉시 반영합니다.
                </span>
              </div>
              <input
                type="checkbox"
                checked={detailedStatus?.autoSync !== false}
                disabled={isSavingPref}
                onChange={(e) => handleUpdatePref({ autoSync: e.target.checked })}
                className="w-4 h-4 accent-primary cursor-pointer shrink-0"
              />
            </label>

            {/* 수동 동기화 옵션 */}
            <label className="flex items-center gap-2 px-1 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={pushLocalToGoogle}
                onChange={(e) => setPushLocalToGoogle(e.target.checked)}
                className="w-3.5 h-3.5 accent-primary cursor-pointer"
              />
              <span className="text-xs text-on-surface-variant">
                동기화 시 기존 다온큐 로컬 일정도 Google 캘린더로 내보내기
              </span>
            </label>

            {/* 최근 동기화 시각 & 지금 동기화 버튼 */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="ui-caption font-mono">
                최근: {formatSyncedTime(detailedStatus?.lastSyncedAt)}
              </span>
              <button
                type="button"
                onClick={handleManualSync}
                disabled={isSyncing}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary hover:opacity-90 text-on-primary ui-button cursor-pointer transition-opacity disabled:opacity-60"
              >
                <RefreshCw size={14} className={isSyncing ? "animate-spin" : ""} />
                <span>{isSyncing ? "동기화 중..." : "지금 동기화"}</span>
              </button>
            </div>

            {/* 연동 해제 영역 */}
            <div className="pt-3 border-t border-outline-variant space-y-2">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={removeImportedOnDisconnect}
                  onChange={(e) => setRemoveImportedOnDisconnect(e.target.checked)}
                  className="w-3.5 h-3.5 accent-primary cursor-pointer"
                />
                <span className="ui-caption">연동 해제 시 Google에서 가져온 일정도 함께 삭제</span>
              </label>
              <div className="flex items-center justify-between gap-2">
                <a
                  href="/api/calendar/google/connect?returnTo=/calendar"
                  className="text-xs font-medium text-primary hover:underline cursor-pointer"
                >
                  다른 Google 계정으로 재연결
                </a>
                <button
                  type="button"
                  onClick={handleDisconnect}
                  disabled={isSavingPref || isSyncing}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-outline-variant text-xs font-medium text-destructive hover:bg-destructive/10 cursor-pointer transition-colors"
                >
                  <Unlink size={13} />
                  <span>연동 해제</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
