"use client";

import React, { useEffect, useState } from "react";
import { Plus, RotateCcw, Trash2 } from "lucide-react";
import { SwitchToggle } from "../common/SwitchToggle";
import { toast } from "@/lib/toast";
import {
  CalendarCategory,
  DEFAULT_CATEGORIES,
} from "@/components/calendar/calendarTypes";

interface CalendarDefaultCategoriesSectionProps {
  onSaved: () => void;
}

export function CalendarDefaultCategoriesSection({
  onSaved,
}: CalendarDefaultCategoriesSectionProps) {
  const [showDefaults, setShowDefaults] = useState(true);
  const [categories, setCategories] = useState<CalendarCategory[]>(
    DEFAULT_CATEGORIES.map((c) => ({ ...c, enabled: true })),
  );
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
          setShowDefaults(data.showDefaultCategories !== false);
          if (Array.isArray(data.defaultCategories) && data.defaultCategories.length > 0) {
            setCategories(data.defaultCategories);
          }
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

  const persist = async (nextShow: boolean, nextCats: CalendarCategory[], silent = false) => {
    setIsSaving(true);
    try {
      const res = await fetch("/api/calendar/categories", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          showDefaultCategories: nextShow,
          defaultCategories: nextCats,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "분류 설정 저장에 실패했습니다.");
        return;
      }
      setShowDefaults(data.showDefaultCategories !== false);
      setCategories(data.defaultCategories || nextCats);
      onSaved();
      if (!silent) toast.success("기본 분류 설정을 저장했습니다.");
    } catch {
      toast.error("분류 설정 저장 중 오류가 발생했습니다.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleMaster = (checked: boolean) => {
    setShowDefaults(checked);
    void persist(checked, categories, false);
  };

  const handleToggleItem = (id: string) => {
    const next = categories.map((c) =>
      c.id === id ? { ...c, enabled: c.enabled === false } : c,
    );
    setCategories(next);
    void persist(showDefaults, next, true);
  };

  const handleUpdateField = (id: string, patch: Partial<CalendarCategory>) => {
    setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const handleAddCategory = () => {
    const label = newLabel.trim();
    if (!label) {
      toast.warning("분류 이름을 입력해 주세요.");
      return;
    }
    const id = `custom_${Date.now().toString(36)}`;
    const next = [...categories, { id, label, color: newColor, enabled: true }];
    setCategories(next);
    setNewLabel("");
    void persist(showDefaults, next, false);
  };

  const handleDeleteCategory = (id: string) => {
    if (categories.length <= 1) {
      toast.warning("최소 1개 이상의 분류는 남겨두거나 상단 스위치를 꺼 주세요.");
      return;
    }
    const next = categories.filter((c) => c.id !== id);
    setCategories(next);
    void persist(showDefaults, next, false);
  };

  const handleRestoreDefaults = () => {
    const restored = DEFAULT_CATEGORIES.map((c) => ({ ...c, enabled: true }));
    setCategories(restored);
    void persist(true, restored, false);
  };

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
          checked={showDefaults}
          onChange={handleToggleMaster}
        />
      </section>

      {showDefaults && (
        <section className="pt-5 space-y-3">
          <div className="divide-y divide-outline-variant/60 border-y border-outline-variant">
            {categories.map((cat) => {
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
                      onBlur={() => void persist(showDefaults, categories, true)}
                      aria-label={`${cat.label} 색상`}
                      className="w-6 h-6 rounded border border-outline-variant bg-transparent cursor-pointer shrink-0 p-0"
                    />
                    <input
                      type="text"
                      value={cat.label}
                      maxLength={20}
                      onChange={(e) => handleUpdateField(cat.id, { label: e.target.value })}
                      onBlur={() => void persist(showDefaults, categories, true)}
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
      )}
    </div>
  );
}
