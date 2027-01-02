"use client";

import React from "react";
import type {
  CalendarCategory,
  CalendarCategoryPreferences,
  CalendarEvent,
} from "./calendarTypes";

interface EventCategorySelectorProps {
  event?: CalendarEvent | null;
  category: string;
  icloudCalendarUrl: string;
  icloudCategories: CalendarCategory[];
  defaultCategories: CalendarCategory[];
  categoryPrefs?: CalendarCategoryPreferences;
  onSelectICloud: (cat: CalendarCategory) => void;
  onSelectDefault: (cat: CalendarCategory) => void;
}

export function EventCategorySelector({
  event,
  category,
  icloudCalendarUrl,
  icloudCategories,
  defaultCategories,
  categoryPrefs,
  onSelectICloud,
  onSelectDefault,
}: EventCategorySelectorProps) {
  return (
    <div>
      <span className="block text-xs font-medium text-on-surface-variant mb-1.5">
        분류
      </span>
      {icloudCategories.length > 0 && (
        <div className="mb-2 space-y-1.5">
          <span className="block text-[11px] text-on-surface-variant">
            iCloud 캘린더 (선택한 캘린더·색상으로 저장 및 이동)
          </span>
          <div className="flex flex-wrap gap-1.5">
            {icloudCategories.map((cat) => {
              const isSelected =
                category === cat.id ||
                (event?.source === "icloud" &&
                  category === "personal" &&
                  icloudCalendarUrl === cat.icloudCalendarUrl);
              const isDisabled = Boolean(cat.readOnly && !isSelected);
              return (
                <button
                  key={cat.id}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => {
                    if (!isDisabled) onSelectICloud(cat);
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs border transition-colors ${
                    isSelected
                      ? "border-primary bg-primary/10 text-primary font-medium"
                      : "border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:text-on-surface"
                  } ${isDisabled ? "opacity-45 cursor-not-allowed" : "cursor-pointer"}`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span>{cat.label}</span>
                  {cat.readOnly && (
                    <span className="text-[11px] opacity-75">읽기 전용</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {defaultCategories.length > 0 && (
        <div
          className={
            icloudCategories.length > 0
              ? "pt-2 border-t border-outline-variant/60 space-y-1.5"
              : ""
          }
        >
          {icloudCategories.length > 0 && (
            <span className="block text-[11px] text-on-surface-variant">
              {categoryPrefs?.syncBuiltinCategoriesToICloud
                ? `다온큐 기본 분류 → '${categoryPrefs.builtinICloudCalendarName || "기본"}' iCloud 캘린더로 전송${categoryPrefs.prefixBuiltinCategoryTag ? " ([분류:이름] 표시)" : ""}`
                : "다온큐 기본 분류 (다온큐에만 저장 · iCloud 전송 안 함)"}
            </span>
          )}
          <div className="flex flex-wrap gap-1.5">
            {defaultCategories.map((cat) => {
              const isSelected =
                category === cat.id &&
                !(
                  event?.source === "icloud" &&
                  cat.id === "personal" &&
                  icloudCalendarUrl
                );
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectDefault(cat)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs border transition-colors cursor-pointer ${
                    isSelected
                      ? "border-primary bg-primary/10 text-primary font-medium"
                      : "border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
