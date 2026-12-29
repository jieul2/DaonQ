"use client";

import { useEffect } from "react";
import type React from "react";
import { Check, Loader2, X } from "lucide-react";
import { SwitchToggle } from "../../../common/SwitchToggle";
import { PRESET_COLORS, type CategoryData } from "../types";

interface CategoryFormModalProps {
  isOpen: boolean;
  editingCategory: CategoryData | null;
  formName: string;
  formDescription: string;
  formColor: string;
  formOrder: number;
  formIsActive: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  onNameChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onColorChange: (value: string) => void;
  onOrderChange: (value: number) => void;
  onIsActiveChange: (value: boolean) => void;
}

export function CategoryFormModal({
  isOpen,
  editingCategory,
  formName,
  formDescription,
  formColor,
  formOrder,
  formIsActive,
  isSubmitting,
  onClose,
  onSubmit,
  onNameChange,
  onDescriptionChange,
  onColorChange,
  onOrderChange,
  onIsActiveChange,
}: CategoryFormModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md bg-surface-container-lowest border border-outline-variant rounded-lg p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
          <h3 className="ui-section-title text-on-surface">
            {editingCategory ? "카테고리 수정" : "새 카테고리"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1.5 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block ui-caption font-medium text-on-surface mb-1">
              이름 *
            </label>
            <input
              type="text"
              value={formName}
              onChange={(e) => onNameChange(e.target.value)}
              placeholder="예: 자유, 정보공유, 프로젝트"
              className="w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant rounded-md text-xs text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              required
            />
          </div>

          <div>
            <label className="block ui-caption font-medium text-on-surface mb-1">
              설명 (선택)
            </label>
            <textarea
              value={formDescription}
              onChange={(e) => onDescriptionChange(e.target.value)}
              placeholder="간단한 용도 안내"
              className="w-full px-3 py-2 h-20 bg-surface-container-lowest border border-outline-variant rounded-md text-xs text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 resize-none leading-relaxed"
            />
          </div>

          <div>
            <label className="block ui-caption font-medium text-on-surface mb-1.5">
              색상
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {PRESET_COLORS.map((col) => {
                const isSelected = formColor === col.id;
                return (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => onColorChange(col.id)}
                    className={`py-1.5 px-2 rounded-md border text-[11px] font-medium flex items-center justify-center gap-1 transition-opacity cursor-pointer ${
                      col.bg
                    } ${
                      isSelected
                        ? "ring-2 ring-primary ring-offset-1 ring-offset-surface-container-lowest"
                        : "opacity-75 hover:opacity-100"
                    }`}
                  >
                    {isSelected && <Check size={11} />}
                    <span className="truncate">{col.label.split(" ")[0]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block ui-caption font-medium text-on-surface mb-1">
                정렬 순서
              </label>
              <input
                type="number"
                value={formOrder}
                onChange={(e) => onOrderChange(Number(e.target.value))}
                min={0}
                className="w-full px-3 py-1.5 bg-surface-container-lowest border border-outline-variant rounded-md text-xs text-on-surface tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              />
            </div>

            <div>
              <label className="block ui-caption font-medium text-on-surface mb-1">
                노출 상태
              </label>
              <div className="h-[34px] flex items-center gap-2">
                <SwitchToggle
                  checked={formIsActive}
                  onChange={() => onIsActiveChange(!formIsActive)}
                />
                <span className="ui-caption text-on-surface">
                  {formIsActive ? "활성" : "비활성"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-outline-variant">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface ui-button cursor-pointer text-xs"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-1.5 rounded-md bg-primary text-on-primary ui-button hover:opacity-90 disabled:opacity-50 cursor-pointer text-xs flex items-center gap-1.5"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={13} className="animate-spin" /> 저장 중...
                </>
              ) : editingCategory ? (
                "저장"
              ) : (
                "등록"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
