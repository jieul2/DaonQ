"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";
import type { CategoryItem } from "./types";

interface TaskModalProps {
  isOpen: boolean;
  isEditing: boolean;
  categories: CategoryItem[];
  title: string;
  setTitle: (v: string) => void;
  categoryId: string;
  setCategoryId: (v: string) => void;
  hasDueDate: boolean;
  setHasDueDate: (v: boolean) => void;
  dueDate: string;
  setDueDate: (v: string) => void;
  memo: string;
  setMemo: (v: string) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function TaskModal({
  isOpen,
  isEditing,
  categories,
  title,
  setTitle,
  categoryId,
  setCategoryId,
  hasDueDate,
  setHasDueDate,
  dueDate,
  setDueDate,
  memo,
  setMemo,
  onClose,
  onSubmit,
}: TaskModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-outline-variant bg-surface-container-lowest p-5 shadow-md space-y-4 text-on-surface"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-outline-variant pb-3">
          <h2 className="text-base font-semibold text-on-surface">
            {isEditing ? "할일 수정" : "새 할일"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-3.5 text-sm">
          <div>
            <label
              htmlFor="task-title"
              className="block text-xs font-medium text-on-surface-variant mb-1"
            >
              제목
            </label>
            <input
              id="task-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="예: 기출문제 20문제 풀이"
              className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-md text-sm text-on-surface focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
              required
              autoFocus
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="task-category"
                className="block text-xs font-medium text-on-surface-variant mb-1"
              >
                카테고리
              </label>
              <select
                id="task-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-2.5 py-2 bg-surface-container-low border border-outline-variant rounded-md text-sm text-on-surface focus:outline-none focus:border-primary cursor-pointer"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="task-due"
                  className="text-xs font-medium text-on-surface-variant"
                >
                  기한
                </label>
                <label className="inline-flex items-center gap-1 cursor-pointer text-[11px] text-on-surface-variant">
                  <input
                    type="checkbox"
                    checked={!hasDueDate}
                    onChange={(e) => setHasDueDate(!e.target.checked)}
                    className="accent-primary w-3.5 h-3.5"
                  />
                  <span>없음</span>
                </label>
              </div>
              {hasDueDate ? (
                <input
                  id="task-due"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-2.5 py-2 bg-surface-container-low border border-outline-variant rounded-md text-sm text-on-surface tabular-nums focus:outline-none focus:border-primary"
                />
              ) : (
                <div className="px-2.5 py-2 rounded-md border border-dashed border-outline-variant text-xs text-on-surface-variant">
                  기한 없음
                </div>
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="task-memo"
                className="text-xs font-medium text-on-surface-variant"
              >
                메모 (선택)
              </label>
              <span className="text-[11px] text-on-surface-variant">마크다운 지원</span>
            </div>
            <textarea
              id="task-memo"
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder="세부 내용이나 링크"
              rows={5}
              className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-md text-sm text-on-surface resize-y leading-relaxed focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-outline-variant">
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
              {isEditing ? "저장" : "추가"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
