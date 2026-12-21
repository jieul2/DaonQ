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
      className={`bg-surface-container-lowest border rounded-2xl p-4 flex flex-col justify-between gap-3 shadow-xs transition-all ${
        category.isActive
          ? "border-outline-variant hover:border-primary/50"
          : "border-outline-variant/40 opacity-60 bg-surface-container-low/40"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className={`ui-badge px-2.5 py-1 rounded-lg border font-bold text-xs ${getCategoryColorClass(
              category.color
            )}`}
          >
            {category.name}
          </span>
          <span className="ui-caption text-on-surface-variant font-mono text-[11px]">
            순서: {category.order}
          </span>
          {!category.isActive && (
            <span className="px-2 py-0.5 rounded-md bg-error/10 text-error text-[10px] font-bold">
              비공개 (숨김)
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onEdit(category)}
            className="p-1.5 rounded-lg hover:bg-surface-container text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
            title="카테고리 수정"
          >
            <Edit2 size={14} />
          </button>
          <button
            type="button"
            onClick={() => onDelete(category)}
            className="p-1.5 rounded-lg hover:bg-surface-container text-on-surface-variant hover:text-error transition-colors cursor-pointer"
            title="카테고리 삭제"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      <p className="ui-caption text-on-surface-variant line-clamp-2">
        {category.description || "등록된 카테고리 설명이 없습니다."}
      </p>

      <div className="pt-2 border-t border-outline-variant/60 flex items-center justify-between text-xs">
        <span className="text-[11px] text-on-surface-variant font-medium">
          사용자 노출 여부
        </span>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold text-on-surface">
            {category.isActive ? "노출 중" : "비노출"}
          </span>
          <SwitchToggle
            checked={category.isActive}
            onChange={() => onToggleActive(category)}
          />
        </div>
      </div>
    </div>
  );
}
