"use client";

import React from "react";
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
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 w-full max-w-sm space-y-4 text-on-surface">
        <div className="flex justify-between items-start gap-2">
          <div>
            <h2 className="ui-section-title text-on-surface">카테고리 관리</h2>
            <p className="ui-caption text-on-surface-variant mt-1 leading-relaxed">
              할일 카테고리를 추가·이름 변경·삭제합니다. 삭제해도 할일은 다른 카테고리로 이동됩니다.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-on-surface-variant hover:text-on-surface cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {categories.map((c) => {
            const count = tasks.filter((t) => t.categoryId === c.id && !t.completed).length;

            return (
              <div key={c.id} className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-md bg-surface-container-low border border-outline-variant flex items-center justify-center text-on-surface-variant shrink-0">
                  <Plus size={14} />
                </div>

                <input
                  type="text"
                  value={c.name}
                  onChange={(e) => onUpdateCategoryName(c.id, e.target.value)}
                  className="flex-1 px-3 py-2 bg-surface-container-low border border-outline-variant rounded-md text-sm text-on-surface font-medium focus:outline-none focus:border-primary"
                />

                <span className="text-xs text-on-surface-variant font-mono tabular-nums w-8 text-right">
                  {count}개
                </span>

                <button
                  type="button"
                  onClick={() => onDeleteCategory(c.id)}
                  className="p-1.5 text-on-surface-variant hover:text-error rounded transition-colors cursor-pointer shrink-0"
                  title="삭제"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-outline-variant">
          <button
            type="button"
            onClick={onAddCategory}
            className="ui-button flex items-center gap-1 px-3 py-1.5 bg-surface-container-low hover:bg-surface-container border border-outline-variant text-on-surface rounded-md transition-colors cursor-pointer"
          >
            <Plus size={14} />
            <span>카테고리 추가</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="ui-button px-4 py-1.5 bg-primary text-on-primary rounded-md transition-opacity hover:opacity-90 cursor-pointer"
          >
            완료
          </button>
        </div>
      </div>
    </div>
  );
}
