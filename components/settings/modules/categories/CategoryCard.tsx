"use client";

import { Edit2, Trash2 } from "lucide-react";
import { SwitchToggle } from "../../common/SwitchToggle";
import { getCategoryColorClass, type CategoryData } from "./types";

interface CategoryCardProps {
  category: CategoryData;
  onEdit: (category: CategoryData) => void;
  onDelete: (category: CategoryData) => void;
  onToggleActive: (category: CategoryData) => void;
}

export function CategoryCard({
  category,
  onEdit,
  onDelete,
  onToggleActive,
}: CategoryCardProps) {
  return (
    <div
      className={`px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-surface-container-low/60 transition-colors ${
        category.isActive ? "" : "opacity-60"
      }`}
    >
      <div className="min-w-0 flex-1 flex items-center gap-3 flex-wrap">
        <span
          className={`px-2 py-0.5 rounded border text-xs font-medium shrink-0 ${getCategoryColorClass(
            category.color
          )}`}
        >
          {category.name}
        </span>
        <span className="text-xs text-on-surface-variant tabular-nums shrink-0">
          순서 {category.order}
        </span>
        {category.description && (
          <span className="text-xs text-on-surface-variant truncate">
            {category.description}
          </span>
        )}
        {!category.isActive && (
          <span className="text-[11px] px-1.5 py-0.5 rounded bg-surface-container text-on-surface-variant shrink-0">
            숨김
          </span>
        )}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <SwitchToggle
          checked={category.isActive}
          onChange={() => onToggleActive(category)}
        />
        <button
          type="button"
          onClick={() => onEdit(category)}
          aria-label="수정"
          title="수정"
          className="p-1.5 rounded hover:bg-surface-container text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
        >
          <Edit2 size={14} />
        </button>
        <button
          type="button"
          onClick={() => onDelete(category)}
          aria-label="삭제"
          title="삭제"
          className="p-1.5 rounded hover:bg-error/10 text-on-surface-variant hover:text-error transition-colors cursor-pointer"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
}
