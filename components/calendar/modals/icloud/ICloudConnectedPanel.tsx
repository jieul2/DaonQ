"use client";

import React from "react";
import { RefreshCw, Unlink } from "lucide-react";
import type { ICloudCalendarListItem, ICloudCalendarStatus } from "../../calendarTypes";

interface ICloudConnectedPanelProps {
  detailedStatus: ICloudCalendarStatus | null;
  calendars: ICloudCalendarListItem[];
  selectedUrls: Set<string>;
  defaultCalUrl: string;
  isLoadingDetails: boolean;
  isSavingPref: boolean;
  isSyncing: boolean;
  pushLocalToICloud: boolean;
  removeImportedOnDisconnect: boolean;
  onToggleCalendar: (calUrl: string) => void;
  onSetDefaultCalendar: (calUrl: string) => void;
  onToggleAutoSync: (checked: boolean) => void;
  onTogglePushLocal: (checked: boolean) => void;
  onToggleRemoveImported: (checked: boolean) => void;
  onManualSync: () => void;
  onStartReconnect: () => void;
  onDisconnect: () => void;
}

function formatSyncedTime(iso?: string | null) {
  if (!iso) return "동기화 이력 없음";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "동기화 이력 없음";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function ICloudConnectedPanel({
  detailedStatus,
  calendars,
  selectedUrls,
  defaultCalUrl,
  isLoadingDetails,
  isSavingPref,
  isSyncing,
  pushLocalToICloud,
  removeImportedOnDisconnect,
  onToggleCalendar,
  onSetDefaultCalendar,
  onToggleAutoSync,
  onTogglePushLocal,
  onToggleRemoveImported,
  onManualSync,
  onStartReconnect,
  onDisconnect,
}: ICloudConnectedPanelProps) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-on-surface">
            동기화할 iCloud 캘린더
          </span>
          <span className="ui-caption tabular-nums">{selectedUrls.size}개 선택됨</span>
        </div>

        {isLoadingDetails && calendars.length === 0 ? (
          <p className="py-3 text-xs text-on-surface-variant">
            캘린더 목록을 불러오는 중...
          </p>
        ) : calendars.length === 0 ? (
          <p className="py-2 text-xs text-on-surface-variant">
            {detailedStatus?.calendarName || "기본 캘린더"}
          </p>
        ) : (
          <div className="divide-y divide-outline-variant/60 border-y border-outline-variant max-h-44 overflow-y-auto">
            {calendars.map((cal) => {
              const checked = selectedUrls.has(cal.url);
              const isDefault = cal.url === defaultCalUrl;
              return (
                <div
                  key={cal.url}
                  className="py-2 px-1 flex items-center justify-between gap-2 text-xs"
                >
                  <label className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={isSavingPref || isSyncing}
                      onChange={() => onToggleCalendar(cal.url)}
                      className="w-3.5 h-3.5 accent-primary cursor-pointer shrink-0"
                    />
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/10"
                      style={{ backgroundColor: cal.color || "#4f46e5" }}
                    />
                    <span className="truncate text-on-surface font-medium">
                      {cal.displayName}
                    </span>
                    {cal.readOnly && (
                      <span className="text-[11px] text-on-surface-variant shrink-0">
                        읽기 전용
                      </span>
                    )}
                  </label>
                  {checked && !cal.readOnly && (
                    <button
                      type="button"
                      disabled={isSavingPref || isDefault}
                      onClick={() => onSetDefaultCalendar(cal.url)}
                      className={`text-[11px] px-1.5 py-0.5 rounded shrink-0 cursor-pointer transition-colors ${
                        isDefault
                          ? "bg-primary-container text-on-primary-container font-medium cursor-default"
                          : "text-on-surface-variant hover:text-primary hover:bg-surface-container-low"
                      }`}
                    >
                      {isDefault ? "기본 저장" : "기본으로"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
        <p className="ui-caption">
          체크한 캘린더를 Apple 색상 그대로 함께 가져오며, 새 다온큐 일정은 &apos;기본 저장&apos;
          캘린더에 등록됩니다.
        </p>
      </div>

      <label className="flex items-center justify-between gap-3 py-2 border-y border-outline-variant/60 cursor-pointer">
        <div className="space-y-0.5">
          <span className="block text-xs font-medium text-on-surface">
            일정 변경 시 iCloud 자동 반영
          </span>
          <span className="block ui-caption">
            생성·수정·이동·삭제를 iCloud 캘린더에 즉시 반영합니다.
          </span>
        </div>
        <input
          type="checkbox"
          checked={detailedStatus?.autoSync !== false}
          disabled={isSavingPref}
          onChange={(e) => onToggleAutoSync(e.target.checked)}
          className="w-4 h-4 accent-primary cursor-pointer shrink-0"
        />
      </label>

      <label className="flex items-center gap-2 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={pushLocalToICloud}
          onChange={(e) => onTogglePushLocal(e.target.checked)}
          className="w-3.5 h-3.5 accent-primary cursor-pointer"
        />
        <span className="text-xs text-on-surface-variant">
          동기화 시 기존 다온큐 로컬 일정도 iCloud로 내보내기
        </span>
      </label>

      <div className="flex items-center justify-between gap-2">
        <span className="ui-caption tabular-nums">
          최근: {formatSyncedTime(detailedStatus?.lastSyncedAt)}
        </span>
        <button
          type="button"
          onClick={onManualSync}
          disabled={isSyncing}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-primary hover:opacity-90 text-on-primary ui-button cursor-pointer disabled:opacity-60"
        >
          <RefreshCw size={13} className={isSyncing ? "animate-spin" : ""} />
          <span>{isSyncing ? "동기화 중..." : "지금 동기화"}</span>
        </button>
      </div>

      <div className="pt-3 border-t border-outline-variant space-y-2">
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={removeImportedOnDisconnect}
            onChange={(e) => onToggleRemoveImported(e.target.checked)}
            className="w-3.5 h-3.5 accent-primary cursor-pointer"
          />
          <span className="ui-caption">연동 해제 시 iCloud에서 가져온 일정도 함께 삭제</span>
        </label>
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onStartReconnect}
            className="text-xs font-medium text-primary hover:underline cursor-pointer"
          >
            다른 Apple ID로 재연결
          </button>
          <button
            type="button"
            onClick={onDisconnect}
            disabled={isSavingPref || isSyncing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-outline-variant text-xs font-medium text-destructive hover:bg-destructive/10 cursor-pointer"
          >
            <Unlink size={13} />
            <span>연동 해제</span>
          </button>
        </div>
      </div>
    </div>
  );
}
