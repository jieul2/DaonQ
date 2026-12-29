"use client";

import React, { useEffect } from "react";
import { Plus, Trash2, X } from "lucide-react";
import type { CategoryItem, TaskItem } from "./types";

interface TaskCategoryModalProps {
  isOpen: boolean;
  categories: CategoryItem[];
  tasks: TaskItem[];
  onClose: () => void;
  onAddCategory: () => void;
  onUpdateCategoryName: (catId: string, newName: string) => void;
  onDeleteCategory: (catId: string) => void;
}

export function TaskCategoryModal({
  isOpen,
  categories,
  tasks,
  onClose,
  onAddCategory,
  onUpdateCategoryName,
  onDeleteCategory,
}: TaskCategoryModalProps) {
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
        className="w-full max-w-sm rounded-xl border border-outline-variant bg-surface-container-lowest p-5 shadow-md space-y-4 text-on-surface"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-outline-variant pb-3">
          <h2 className="text-base font-semibold text-on-surface">카테고리 관리</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <ul className="divide-y divide-outline-variant border border-outline-variant rounded-md max-h-64 overflow-y-auto">
          {categories.map((c) => {
            const count = tasks.filter((t) => t.categoryId === c.id && !t.completed).length;

            return (
              <li key={c.id} className="flex items-center gap-2 px-2.5 py-2">
                <input
                  type="text"
                  value={c.name}
                  onChange={(e) => onUpdateCategoryName(c.id, e.target.value)}
                  aria-label="카테고리 이름"
                  className="flex-1 px-2 py-1 bg-transparent border border-transparent hover:border-outline-variant focus:border-primary focus:bg-surface-container-low rounded text-sm text-on-surface focus:outline-none"
                />

                <span className="text-xs text-on-surface-variant tabular-nums shrink-0">
                  {count}
                </span>

                <button
                  type="button"
                  onClick={() => onDeleteCategory(c.id)}
                  aria-label="카테고리 삭제"
                  title="삭제"
                  className="p-1 rounded text-on-surface-variant hover:text-error hover:bg-error/10 cursor-pointer shrink-0 transition-colors"
                >
                  <Trash2 size={14} />
                </button>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-outline-variant">
          <button
            type="button"
            onClick={onAddCategory}
            className="ui-button inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface cursor-pointer"
          >
            <Plus size={13} />
            <span>추가</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="ui-button px-4 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer"
          >
            완료
          </button>
        </div>
      </div>
    </div>
  );
}
