"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Clock } from "lucide-react";

interface TimePickerFieldProps {
  value: string; // "HH:mm"
  onChange: (nextTime: string) => void;
  ariaLabel?: string;
}

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, "0"));

function formatKoreanTime(hhmm: string): string {
  const [hStr, mStr] = (hhmm || "09:00").split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return hhmm;
  const period = h < 12 ? "오전" : "오후";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${period} ${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function TimePickerField({
  value,
  onChange,
  ariaLabel = "시간 선택",
}: TimePickerFieldProps) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const activeHourRef = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  const [curHour = "09", curMin = "00"] = (value || "09:00").split(":");
  const snappedMin = String(Math.round(Number(curMin) / 5) * 5 % 60).padStart(2, "0");

  useEffect(() => {
    if (!isOpen) return;
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (btnRef.current?.contains(target) || popRef.current?.contains(target)) return;
      setIsOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && activeHourRef.current) {
      activeHourRef.current.scrollIntoView({ block: "center" });
    }
  }, [isOpen]);

  const handleToggle = () => {
    if (isOpen) {
      setIsOpen(false);
      return;
    }
    const rect = btnRef.current?.getBoundingClientRect();
    if (rect) {
      const popW = 168;
      const popH = 228;
      const left = Math.max(8, Math.min(window.innerWidth - popW - 8, rect.left));
      const openAbove = rect.bottom + popH > window.innerHeight - 12 && rect.top > popH + 12;
      const top = openAbove ? Math.max(8, rect.top - popH - 6) : rect.bottom + 6;
      setPos({ top, left });
    }
    setIsOpen(true);
  };

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={handleToggle}
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        className={`w-full inline-flex items-center gap-2 px-2.5 py-2 rounded-md border text-xs tabular-nums transition-colors cursor-pointer ${
          isOpen
            ? "border-primary bg-surface-container-lowest ring-2 ring-primary/20 text-on-surface"
            : "border-outline-variant bg-surface-container-low hover:border-primary/50 text-on-surface"
        }`}
      >
        <Clock size={13} className="text-on-surface-variant shrink-0" />
        <span className="truncate font-medium">{formatKoreanTime(value)}</span>
      </button>

      {isOpen &&
        pos &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popRef}
            style={{ top: `${pos.top}px`, left: `${pos.left}px` }}
            onClick={(e) => e.stopPropagation()}
            className="fixed w-[168px] rounded-lg border border-outline-variant bg-surface-container-lowest shadow-md p-1.5 z-[9999] select-none"
          >
            <div className="grid grid-cols-2 gap-1 text-[11px] font-medium text-on-surface-variant px-1 pb-1 border-b border-outline-variant/60">
              <span className="text-center">시</span>
              <span className="text-center">분</span>
            </div>
            <div className="grid grid-cols-2 gap-1 pt-1">
              <div className="h-[192px] overflow-y-auto scrollbar-thin pr-0.5 space-y-0.5">
                {HOURS.map((h) => {
                  const active = h === curHour;
                  return (
                    <button
                      key={h}
                      ref={active ? activeHourRef : undefined}
                      type="button"
                      onClick={() => onChange(`${h}:${snappedMin}`)}
                      className={`w-full py-1 rounded text-xs tabular-nums text-center cursor-pointer transition-colors ${
                        active
                          ? "bg-primary text-on-primary font-semibold"
                          : "text-on-surface hover:bg-surface-container-low"
                      }`}
                    >
                      {h}
                    </button>
                  );
                })}
              </div>
              <div className="h-[192px] overflow-y-auto scrollbar-thin pl-0.5 space-y-0.5 border-l border-outline-variant/50">
                {MINUTES.map((m) => {
                  const active = m === snappedMin;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        onChange(`${curHour}:${m}`);
                        setIsOpen(false);
                      }}
                      className={`w-full py-1 rounded text-xs tabular-nums text-center cursor-pointer transition-colors ${
                        active
                          ? "bg-primary text-on-primary font-semibold"
                          : "text-on-surface hover:bg-surface-container-low"
                      }`}
                    >
                      {m}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
