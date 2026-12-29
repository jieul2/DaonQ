"use client";

import React, { useEffect, useState } from "react";
import { Calendar, FolderGit2, X } from "lucide-react";
import type { BacklogItem } from "@/lib/roadmapTypes";
import { PROMOTE_COLORS } from "../types";

interface PromoteBacklogModalProps {
  item: BacklogItem | null;
  itemTitle: string;
  setItemTitle: (value: string) => void;
  startDate: string;
  setStartDate: (value: string) => void;
  endDate: string;
  setEndDate: (value: string) => void;
  color: string;
  setColor: (value: string) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function PromoteBacklogModal({
  item,
  itemTitle,
  setItemTitle,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  color,
  setColor,
  onClose,
  onSubmit,
}: PromoteBacklogModalProps) {
  const [error, setError] = useState("");

  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item, onClose]);

  if (!item) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemTitle.trim()) {
      setError("항목 이름을 입력하세요.");
      return;
    }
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
        className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 w-full max-w-md shadow-md space-y-4 text-on-surface"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center border-b border-outline-variant pb-3">
          <div className="flex items-center gap-2">
            <FolderGit2 size={16} className="text-primary" />
            <h3 className="font-semibold text-base text-on-surface">프로젝트로 전환</h3>
          </div>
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
            <label htmlFor="promote-title" className="block text-xs font-medium text-on-surface-variant mb-1">
              첫 일정 항목명
            </label>
            <input
              id="promote-title"
              type="text"
              value={itemTitle}
              onChange={(e) => setItemTitle(e.target.value)}
              className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-md text-sm focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="promote-start" className="block text-xs font-medium text-on-surface-variant mb-1">
                시작일
              </label>
              <input
                id="promote-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-2.5 py-2 bg-surface-container-low border border-outline-variant rounded-md text-sm tabular-nums focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
                required
              />
            </div>
            <div>
              <label htmlFor="promote-end" className="block text-xs font-medium text-on-surface-variant mb-1">
                종료일
              </label>
              <input
                id="promote-end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-2.5 py-2 bg-surface-container-low border border-outline-variant rounded-md text-sm tabular-nums focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
                required
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-on-surface-variant mb-1.5">색상</span>
            <div className="flex gap-2">
              {PROMOTE_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  aria-label={`색상 ${c}`}
                  style={{ backgroundColor: c }}
                  className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                    color === c
                      ? "ring-2 ring-offset-2 ring-offset-surface-container-lowest ring-primary scale-105"
                      : "opacity-75 hover:opacity-100"
                  }`}
                />
              ))}
            </div>
          </div>

          <p className="text-xs text-on-surface-variant bg-surface-container-low border border-outline-variant rounded-md px-3 py-2">
            이 항목만의 새 로드맵이 생성되며, 다른 프로젝트의 일정은 포함되지 않습니다.
          </p>

          {error && <p className="text-xs text-error">{error}</p>}

          <div className="flex justify-end gap-2 pt-2 border-t border-outline-variant">
            <button
              type="button"
              onClick={onClose}
              className="ui-button px-3.5 py-2 bg-surface-container-low hover:bg-surface-container border border-outline-variant rounded-md cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              className="ui-button px-4 py-2 bg-primary text-on-primary rounded-md cursor-pointer hover:opacity-90 inline-flex items-center gap-1.5"
            >
              <Calendar size={14} />
              <span>전환하기</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
