"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";

interface ProjectPeriodModalProps {
  startDate: string;
  endDate: string;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export function ProjectPeriodModal({
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  onSubmit,
  onClose,
}: ProjectPeriodModalProps) {
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (startDate > endDate) {
      setError("종료일은 시작일 이후여야 합니다.");
      return;
    }
    setError("");
    onSubmit(e);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-xl border border-outline-variant bg-surface-container-lowest p-5 shadow-md space-y-4 text-on-surface"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-outline-variant pb-3">
          <h3 className="text-base font-semibold">프로젝트 기간 수정</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
          <div>
            <label htmlFor="period-start" className="block text-xs font-medium text-on-surface-variant mb-1">
              시작일
            </label>
            <input
              id="period-start"
              type="date"
              value={startDate}
              onChange={(e) => onStartDateChange(e.target.value)}
              className="w-full px-3 py-2 rounded-md border border-outline-variant bg-surface-container-low text-sm tabular-nums focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
              required
            />
          </div>

          <div>
            <label htmlFor="period-end" className="block text-xs font-medium text-on-surface-variant mb-1">
              종료일
            </label>
            <input
              id="period-end"
              type="date"
              value={endDate}
              onChange={(e) => onEndDateChange(e.target.value)}
              className="w-full px-3 py-2 rounded-md border border-outline-variant bg-surface-container-low text-sm tabular-nums focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
              required
            />
          </div>

          {error && <p className="text-xs text-error">{error}</p>}

          <div className="flex justify-end gap-2 pt-2 border-t border-outline-variant">
            <button
              type="button"
              onClick={onClose}
              className="ui-button px-3.5 py-2 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              className="ui-button px-4 py-2 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer"
            >
              저장
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
