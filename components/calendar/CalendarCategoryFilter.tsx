"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Filter } from "lucide-react";
import { CalendarCategory, DEFAULT_CATEGORIES } from "./calendarTypes";

interface CalendarCategoryFilterProps {
  icloudCategories: CalendarCategory[];
  defaultCategories?: CalendarCategory[];
  localOnlyCount?: number;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  selectedCategoryFilter: string;
  setSelectedCategoryFilter: (cat: string) => void;
}

export function CalendarCategoryFilter({
  icloudCategories,
  defaultCategories = DEFAULT_CATEGORIES,
  localOnlyCount = 0,
  isOpen,
  setIsOpen,
  selectedCategoryFilter,
  setSelectedCategoryFilter,
}: CalendarCategoryFilterProps) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (btnRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setIsOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    const onReposition = (e: Event) => {
      if (
        e.type === "scroll" &&
        e.target instanceof Node &&
        menuRef.current?.contains(e.target)
      ) {
        return;
      }
      const rect = btnRef.current?.getBoundingClientRect();
      if (!rect || rect.bottom < 0 || rect.top > window.innerHeight) {
        setIsOpen(false);
        return;
      }
      const menuW = 192;
      const left = Math.max(8, Math.min(window.innerWidth - menuW - 8, rect.right - menuW));
      setPos({ top: rect.bottom + 6, left });
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onReposition, true);
    window.addEventListener("resize", onReposition);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onReposition, true);
      window.removeEventListener("resize", onReposition);
    };
  }, [isOpen, setIsOpen]);

  const handleToggle = () => {
    if (isOpen) {
      setIsOpen(false);
      return;
    }
    const rect = btnRef.current?.getBoundingClientRect();
    if (rect) {
      const menuW = 192;
      const left = Math.max(8, Math.min(window.innerWidth - menuW - 8, rect.right - menuW));
      setPos({ top: rect.bottom + 6, left });
    }
    setIsOpen(true);
  };

  const activeLabel =
    selectedCategoryFilter === "all"
      ? "분류"
      : selectedCategoryFilter === "local-only"
      ? "로컬 전용"
      : defaultCategories.find((c) => c.id === selectedCategoryFilter)?.label ||
        icloudCategories.find((c) => c.id === selectedCategoryFilter)?.label ||
        "분류";

  const renderCategoryItem = (c: CalendarCategory) => (
    <button
      type="button"
      key={c.id}
      onClick={() => {
        setSelectedCategoryFilter(c.id);
        setIsOpen(false);
      }}
      className={`w-full text-left px-2.5 py-1.5 rounded text-xs flex items-center gap-2 cursor-pointer transition-colors ${
        selectedCategoryFilter === c.id
          ? "bg-primary/10 text-primary font-medium"
          : "text-on-surface hover:bg-surface-container-low"
      }`}
    >
      <span
        className="w-2 h-2 rounded-full shrink-0"
        style={{ backgroundColor: c.color }}
      />
      <span className="truncate">{c.label}</span>
    </button>
  );

  return (
    <div className="shrink-0">
      <button
        ref={btnRef}
        type="button"
        onClick={handleToggle}
        aria-expanded={isOpen}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
          selectedCategoryFilter !== "all"
            ? "border-primary/40 bg-primary/10 text-primary"
            : "border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface"
        }`}
      >
        <Filter size={12} />
        <span>{activeLabel}</span>
      </button>

      {isOpen &&
        pos &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            style={{ top: `${pos.top}px`, left: `${pos.left}px` }}
            className="fixed w-48 max-h-80 overflow-y-auto bg-surface-container-lowest border border-outline-variant rounded-lg shadow-md p-1 z-[9999] space-y-0.5"
          >
            <button
              type="button"
              onClick={() => {
                setSelectedCategoryFilter("all");
                setIsOpen(false);
              }}
              className={`w-full text-left px-2.5 py-1.5 rounded text-xs cursor-pointer transition-colors ${
                selectedCategoryFilter === "all"
                  ? "bg-primary/10 text-primary font-medium"
                  : "text-on-surface hover:bg-surface-container-low"
              }`}
            >
              전체 일정
            </button>

            {icloudCategories.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategoryFilter("local-only");
                  setIsOpen(false);
                }}
                className={`w-full text-left px-2.5 py-1.5 rounded text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                  selectedCategoryFilter === "local-only"
                    ? "bg-primary/10 text-primary font-medium"
                    : "text-on-surface hover:bg-surface-container-low"
                }`}
              >
                <span className="truncate">로컬 전용 (iCloud 미전송)</span>
                {localOnlyCount > 0 && (
                  <span className="text-[11px] tabular-nums opacity-75 shrink-0">
                    {localOnlyCount}
                  </span>
                )}
              </button>
            )}

            {icloudCategories.length > 0 && (
              <>
                <div className="my-1 border-t border-outline-variant/60" />
                <p className="px-2.5 pt-1 pb-0.5 text-[11px] font-medium text-on-surface-variant">
                  iCloud 캘린더
                </p>
                {icloudCategories.map(renderCategoryItem)}
              </>
            )}

            {defaultCategories.length > 0 && (
              <>
                <div className="my-1 border-t border-outline-variant/60" />
                {icloudCategories.length > 0 && (
                  <p className="px-2.5 pt-1 pb-0.5 text-[11px] font-medium text-on-surface-variant">
                    다온큐 기본 분류
                  </p>
                )}
                {defaultCategories.map(renderCategoryItem)}
              </>
            )}
          </div>,
          document.body,
        )}
    </div>
  );
}
