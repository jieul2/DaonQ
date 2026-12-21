"use client";

import type React from "react";
import { Check, Loader2, Tag, X } from "lucide-react";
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
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in">
      <div className="w-full max-w-md bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 shadow-md space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
          <h3 className="ui-card-title text-on-surface flex items-center gap-2">
            <Tag className="w-4 h-4 text-primary" />
            {editingCategory ? "카테고리 수정" : "새 카테고리 추가"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block ui-caption font-bold text-on-surface mb-1">
              카테고리 이름 *
            </label>
            <input
              type="text"
              value={formName}
              onChange={(e) => onNameChange(e.target.value)}
              placeholder="예: 자유, 정보공유, 기술/개발, 프로젝트"
              className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-xl text-xs text-on-surface outline-hidden focus:border-primary font-medium"
              required
            />
          </div>

          <div>
            <label className="block ui-caption font-bold text-on-surface mb-1">
              카테고리 설명 (선택)
            </label>
            <textarea
              value={formDescription}
              onChange={(e) => onDescriptionChange(e.target.value)}
              placeholder="카테고리의 용도나 안내 문구를 간단히 작성하세요."
              className="w-full px-3 py-2 h-20 bg-surface-container-low border border-outline-variant rounded-xl text-xs text-on-surface outline-hidden focus:border-primary resize-none leading-relaxed"
            />
          </div>

          <div>
            <label className="block ui-caption font-bold text-on-surface mb-1.5">
              뱃지 색상 테마
            </label>
            <div className="grid grid-cols-4 gap-2">
              {PRESET_COLORS.map((col) => {
                const isSelected = formColor === col.id;
                return (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => onColorChange(col.id)}
                    className={`p-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                      col.bg
                    } ${
                      isSelected
                        ? "ring-2 ring-primary ring-offset-2 ring-offset-surface-container-lowest"
                        : "opacity-75 hover:opacity-100"
                    }`}
                  >
                    {isSelected && <Check size={12} />}
                    <span className="text-[11px] truncate">
                      {col.label.split(" ")[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block ui-caption font-bold text-on-surface mb-1">
                정렬 순서 (숫자)
              </label>
              <input
                type="number"
                value={formOrder}
                onChange={(e) => onOrderChange(Number(e.target.value))}
                min={0}
                className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-xl text-xs text-on-surface outline-hidden focus:border-primary font-mono font-medium"
              />
            </div>

            <div>
              <label className="block ui-caption font-bold text-on-surface mb-1">
                즉시 노출 활성화
              </label>
              <div className="h-[38px] flex items-center gap-2">
                <SwitchToggle
                  checked={formIsActive}
                  onChange={() => onIsActiveChange(!formIsActive)}
                />
                <span className="ui-caption font-semibold">
                  {formIsActive ? "활성화" : "비활성화"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-outline-variant">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-surface-container text-on-surface-variant hover:bg-surface-container-high ui-button cursor-pointer text-xs font-semibold"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl bg-primary text-on-primary ui-button hover:opacity-90 disabled:opacity-50 shadow-xs cursor-pointer text-xs font-bold flex items-center gap-1.5"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={13} className="animate-spin" /> 저장 중...
                </>
              ) : editingCategory ? (
                "수정사항 저장"
              ) : (
                "카테고리 등록"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
