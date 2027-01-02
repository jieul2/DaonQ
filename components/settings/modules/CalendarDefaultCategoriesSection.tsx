"use client";

import React, { useEffect, useState } from "react";
import { Plus, RotateCcw, Trash2 } from "lucide-react";
import { SwitchToggle } from "../common/SwitchToggle";
import { toast } from "@/lib/toast";
import {
  CalendarCategory,
  DEFAULT_CATEGORIES,
  ICloudCalendarStatus,
} from "@/components/calendar/calendarTypes";

interface CalendarDefaultCategoriesSectionProps {
  icloudStatus: ICloudCalendarStatus | null;
  onSaved: () => void;
}

interface PrefPayload {
  showDefaultCategories: boolean;
  syncBuiltinCategoriesToICloud: boolean;
  prefixBuiltinCategoryTag: boolean;
  builtinICloudCalendarUrl: string;
  builtinICloudCalendarName: string;
  defaultCategories: CalendarCategory[];
}

export function CalendarDefaultCategoriesSection({
  icloudStatus,
  onSaved,
}: CalendarDefaultCategoriesSectionProps) {
  const [prefs, setPrefs] = useState<PrefPayload>({
    showDefaultCategories: true,
    syncBuiltinCategoriesToICloud: false,
    prefixBuiltinCategoryTag: true,
    builtinICloudCalendarUrl: "",
    builtinICloudCalendarName: "",
    defaultCategories: DEFAULT_CATEGORIES.map((c) => ({ ...c, enabled: true })),
  });
  const [isSaving, setIsSaving] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [newColor, setNewColor] = useState("#0ea5e9");

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const res = await fetch("/api/calendar/categories", { cache: "no-store" });
        if (res.ok && !ignore) {
          const data = await res.json();
          setPrefs({
            showDefaultCategories: data.showDefaultCategories !== false,
            syncBuiltinCategoriesToICloud: data.syncBuiltinCategoriesToICloud === true,
            prefixBuiltinCategoryTag: data.prefixBuiltinCategoryTag !== false,
            builtinICloudCalendarUrl: data.builtinICloudCalendarUrl || "",
            builtinICloudCalendarName: data.builtinICloudCalendarName || "",
            defaultCategories:
              Array.isArray(data.defaultCategories) && data.defaultCategories.length > 0
                ? data.defaultCategories
                : DEFAULT_CATEGORIES.map((c) => ({ ...c, enabled: true })),
          });
        }
      } catch (err) {
        console.warn("Failed to load calendar category preferences:", err);
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, []);

  const writableCalendars = (
    icloudStatus?.calendars && icloudStatus.calendars.length > 0
      ? icloudStatus.calendars
          .filter((c) => !c.readOnly)
          .map((c) => ({ url: c.url, name: c.displayName }))
      : (icloudStatus?.selectedCalendars || []).map((c) => ({
          url: c.url,
          name: c.name,
        }))
  );

  const persist = async (next: PrefPayload, silent = false) => {
    setIsSaving(true);
    try {
      const res = await fetch("/api/calendar/categories", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "분류 설정 저장에 실패했습니다.");
        return;
      }
      setPrefs({
        showDefaultCategories: data.showDefaultCategories !== false,
        syncBuiltinCategoriesToICloud: data.syncBuiltinCategoriesToICloud === true,
        prefixBuiltinCategoryTag: data.prefixBuiltinCategoryTag !== false,
        builtinICloudCalendarUrl: data.builtinICloudCalendarUrl || "",
        builtinICloudCalendarName: data.builtinICloudCalendarName || "",
        defaultCategories: data.defaultCategories || next.defaultCategories,
      });
      onSaved();
      if (!silent) toast.success("기본 분류 설정을 저장했습니다.");
    } catch {
      toast.error("분류 설정 저장 중 오류가 발생했습니다.");
    } finally {
      setIsSaving(false);
    }
  };

  const updateAndSave = (patch: Partial<PrefPayload>, silent = false) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    void persist(next, silent);
  };

  const handleToggleItem = (id: string) => {
    const defaultCategories = prefs.defaultCategories.map((c) =>
      c.id === id ? { ...c, enabled: c.enabled === false } : c,
    );
    updateAndSave({ defaultCategories }, true);
  };

  const handleUpdateField = (id: string, patch: Partial<CalendarCategory>) => {
    setPrefs((prev) => ({
      ...prev,
      defaultCategories: prev.defaultCategories.map((c) =>
        c.id === id ? { ...c, ...patch } : c,
      ),
    }));
  };

  const handleAddCategory = () => {
    const label = newLabel.trim();
    if (!label) {
      toast.warning("분류 이름을 입력해 주세요.");
      return;
    }
    const id = `custom_${Date.now().toString(36)}`;
    const defaultCategories = [
      ...prefs.defaultCategories,
      { id, label, color: newColor, enabled: true },
    ];
    setNewLabel("");
    updateAndSave({ defaultCategories }, false);
  };

  const handleDeleteCategory = (id: string) => {
    if (prefs.defaultCategories.length <= 1) {
      toast.warning("최소 1개 이상의 분류는 남겨두거나 상단 스위치를 꺼 주세요.");
      return;
    }
    const defaultCategories = prefs.defaultCategories.filter((c) => c.id !== id);
    updateAndSave({ defaultCategories }, false);
  };

  const handleRestoreDefaults = () => {
    const defaultCategories = DEFAULT_CATEGORIES.map((c) => ({ ...c, enabled: true }));
    updateAndSave({ showDefaultCategories: true, defaultCategories }, false);
  };

  const selectedBuiltinUrl =
    prefs.builtinICloudCalendarUrl ||
    icloudStatus?.calendarUrl ||
    writableCalendars[0]?.url ||
    "";

  return (
    <div className="w-full divide-y divide-outline-variant pt-4 border-t border-outline-variant">
      <section className="pb-5 flex items-start justify-between gap-4">
        <div className="space-y-0.5 min-w-0">
          <h2 className="ui-section-title text-on-surface">다온큐 기본 분류 관리</h2>
          <p className="ui-caption text-on-surface-variant">
            iCloud 캘린더만 쓰신다면 끌 수 있습니다. 켜 두면 이름·색상·사용 여부를 직접 조정할 수 있습니다.
          </p>
        </div>
        <SwitchToggle
          ariaLabel="다온큐 기본 분류 사용"
          checked={prefs.showDefaultCategories}
          onChange={(checked) => updateAndSave({ showDefaultCategories: checked })}
        />
      </section>

      {prefs.showDefaultCategories && (
        <>
          <section className="py-5 space-y-3">
            <div className="divide-y divide-outline-variant/60 border-y border-outline-variant">
              {prefs.defaultCategories.map((cat) => {
                const enabled = cat.enabled !== false;
                return (
                  <div
                    key={cat.id}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <input
                        type="color"
                        value={cat.color}
                        onChange={(e) => handleUpdateField(cat.id, { color: e.target.value })}
                        onBlur={() => void persist(prefs, true)}
                        aria-label={`${cat.label} 색상`}
                        className="w-6 h-6 rounded border border-outline-variant bg-transparent cursor-pointer shrink-0 p-0"
                      />
                      <input
                        type="text"
                        value={cat.label}
                        maxLength={20}
                        onChange={(e) => handleUpdateField(cat.id, { label: e.target.value })}
                        onBlur={() => void persist(prefs, true)}
                        aria-label="분류 이름"
                        className={`w-full max-w-[180px] px-2 py-1 rounded border border-transparent hover:border-outline-variant focus:border-primary bg-transparent focus:bg-surface-container-low text-sm text-on-surface focus:outline-none ${
                          enabled ? "" : "opacity-50 line-through"
                        }`}
                      />
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <SwitchToggle
                        ariaLabel={`${cat.label} 표시`}
                        checked={enabled}
                        onChange={() => handleToggleItem(cat.id)}
                      />
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => handleDeleteCategory(cat.id)}
                        aria-label={`${cat.label} 삭제`}
                        className="p-1.5 rounded text-on-surface-variant hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={newColor}
                  onChange={(e) => setNewColor(e.target.value)}
                  aria-label="새 분류 색상"
                  className="w-7 h-7 rounded border border-outline-variant bg-transparent cursor-pointer p-0"
                />
                <input
                  type="text"
                  value={newLabel}
                  maxLength={20}
                  onChange={(e) => setNewLabel(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddCategory();
                    }
                  }}
                  placeholder="새 분류 이름"
                  className="w-40 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-low text-xs text-on-surface focus:outline-none focus:border-primary"
                />
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleAddCategory}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-xs font-medium text-on-surface cursor-pointer"
                >
                  <Plus size={13} />
                  <span>추가</span>
                </button>
              </div>

              <button
                type="button"
                disabled={isSaving}
                onClick={handleRestoreDefaults}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low cursor-pointer"
              >
                <RotateCcw size={12} />
                <span>기본값 복원</span>
              </button>
            </div>
          </section>

          {/* 다온큐 기본 분류 → iCloud 연동 규칙 */}
          <section className="pt-5 space-y-3">
            <label className="flex items-start justify-between gap-4 cursor-pointer">
              <div className="space-y-0.5 min-w-0">
                <p className="ui-card-title text-on-surface">
                  기본 분류 일정을 iCloud로 전송
                </p>
                <p className="ui-caption text-on-surface-variant">
                  체크하지 않으면 다온큐 기본 분류 일정은 다온큐에만 저장되고 iCloud로 보내지 않습니다.
                </p>
              </div>
              <input
                type="checkbox"
                checked={prefs.syncBuiltinCategoriesToICloud}
                disabled={isSaving}
                onChange={(e) => {
                  const checked = e.target.checked;
                  const target = writableCalendars.find((c) => c.url === selectedBuiltinUrl);
                  updateAndSave({
                    syncBuiltinCategoriesToICloud: checked,
                    ...(checked && target
                      ? {
                          builtinICloudCalendarUrl: target.url,
                          builtinICloudCalendarName: target.name,
                        }
                      : {}),
                  });
                }}
                className="w-4 h-4 mt-0.5 accent-primary cursor-pointer shrink-0"
              />
            </label>

            {prefs.syncBuiltinCategoriesToICloud && (
              <div className="pl-3 border-l-2 border-outline-variant space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label
                    htmlFor="builtin-icloud-target"
                    className="text-xs font-medium text-on-surface"
                  >
                    보낼 iCloud 캘린더
                  </label>
                  {writableCalendars.length > 0 ? (
                    <select
                      id="builtin-icloud-target"
                      value={selectedBuiltinUrl}
                      disabled={isSaving}
                      onChange={(e) => {
                        const chosen = writableCalendars.find((c) => c.url === e.target.value);
                        updateAndSave({
                          builtinICloudCalendarUrl: e.target.value,
                          builtinICloudCalendarName: chosen?.name || "",
                        });
                      }}
                      className="w-full sm:w-56 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-low text-xs text-on-surface focus:outline-none focus:border-primary"
                    >
                      {writableCalendars.map((c) => (
                        <option key={c.url} value={c.url}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="ui-caption">iCloud 캘린더를 먼저 연결해 주세요.</span>
                  )}
                </div>

                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={prefs.prefixBuiltinCategoryTag}
                    disabled={isSaving}
                    onChange={(e) =>
                      updateAndSave({ prefixBuiltinCategoryTag: e.target.checked })
                    }
                    className="w-3.5 h-3.5 accent-primary cursor-pointer"
                  />
                  <span className="text-xs text-on-surface-variant">
                    iCloud 제목 앞에 <code className="text-on-surface">[분류:이름]</code> 문구 자동 붙이기
                  </span>
                </label>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
