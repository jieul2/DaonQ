"use client";

import React, { useState, useEffect } from "react";
import { X } from "lucide-react";
import { BAR_COLOR_OPTIONS, DEFAULT_BAR_COLOR } from "../types";
import { getDefaultProjectPeriod } from "../timelineUtils";

interface ProjectCreateModalProps {
  onClose: () => void;
  onCreate: (input: {
    title: string;
    description: string;
    startDate: string;
    endDate: string;
    color: string;
  }) => Promise<void>;
}

export function ProjectCreateModal({ onClose, onCreate }: ProjectCreateModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState(() => getDefaultProjectPeriod().startDate);
  const [endDate, setEndDate] = useState(() => getDefaultProjectPeriod().endDate);
  const [color, setColor] = useState<string>(DEFAULT_BAR_COLOR);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError("프로젝트 이름을 입력하세요.");
      return;
    }
    if (startDate > endDate) {
      setError("종료일은 시작일 이후여야 합니다.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      await onCreate({
        title: trimmed,
        description: description.trim(),
        startDate,
        endDate,
        color,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-outline-variant bg-surface-container-lowest p-5 shadow-md space-y-4 text-on-surface"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-outline-variant pb-3">
          <h3 className="text-base font-semibold">새 프로젝트 만들기</h3>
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
            <label htmlFor="proj-create-title" className="block text-xs font-medium text-on-surface-variant mb-1">
              프로젝트 이름
            </label>
            <input
              id="proj-create-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="예: 상반기 서비스 리뉴얼"
              autoFocus
              className="w-full px-3 py-2 rounded-md border border-outline-variant bg-surface-container-low text-sm text-on-surface focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
              required
            />
          </div>

          <div>
            <label htmlFor="proj-create-desc" className="block text-xs font-medium text-on-surface-variant mb-1">
              메모 (선택)
            </label>
            <textarea
              id="proj-create-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="목표나 범위 메모"
              className="w-full px-3 py-2 rounded-md border border-outline-variant bg-surface-container-low text-sm text-on-surface focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30 resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="proj-create-start" className="block text-xs font-medium text-on-surface-variant mb-1">
                시작일
              </label>
              <input
                id="proj-create-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-2.5 py-2 rounded-md border border-outline-variant bg-surface-container-low text-sm text-on-surface tabular-nums focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
                required
              />
            </div>
            <div>
              <label htmlFor="proj-create-end" className="block text-xs font-medium text-on-surface-variant mb-1">
                종료일
              </label>
              <input
                id="proj-create-end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-2.5 py-2 rounded-md border border-outline-variant bg-surface-container-low text-sm text-on-surface tabular-nums focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
                required
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-on-surface-variant mb-1.5">색상</span>
            <div className="flex items-center gap-2">
              {BAR_COLOR_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setColor(opt.color)}
                  aria-label={opt.label}
                  style={{ backgroundColor: opt.color }}
                  className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                    color === opt.color
                      ? "ring-2 ring-offset-2 ring-offset-surface-container-lowest ring-primary scale-105"
                      : "opacity-75 hover:opacity-100"
                  }`}
                />
              ))}
            </div>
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
              disabled={submitting}
              className="ui-button px-4 py-2 rounded-md bg-primary text-on-primary hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? "생성 중..." : "만들기"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
