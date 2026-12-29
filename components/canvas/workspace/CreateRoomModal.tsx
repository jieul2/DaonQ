"use client";

import { LayoutGrid, Plus, X } from "lucide-react";

interface CreateRoomModalProps {
  isOpen: boolean;
  categories: string[];
  title: string;
  category: string;
  description: string;
  onTitleChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function CreateRoomModal({
  isOpen,
  categories,
  title,
  category,
  description,
  onTitleChange,
  onCategoryChange,
  onDescriptionChange,
  onClose,
  onSubmit,
}: CreateRoomModalProps) {
  if (!isOpen) return null;

  const selectableCategories = categories.filter((c) => c !== "전체");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 animate-in fade-in duration-150">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl w-full max-w-md p-6 shadow-md animate-in zoom-in-95 duration-100">
        <div className="flex items-center justify-between pb-4 border-b border-outline-variant">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <LayoutGrid size={18} />
            </div>
            <div>
              <h3 className="ui-section-title">새 아이디어 회의실 개설</h3>
              <p className="ui-caption">팀원들과 함께할 독립된 캔버스 룸을 생성합니다.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
            aria-label="모달 닫기"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="flex flex-col gap-4 mt-4">
          <div>
            <label className="block text-xs font-bold text-on-surface mb-1">
              회의실 이름 <span className="text-primary">*</span>
            </label>
            <input
              type="text"
              placeholder="예: 2026 하반기 신규 기능 브레인스토밍"
              value={title}
              onChange={(e) => onTitleChange(e.target.value)}
              required
              className="w-full bg-surface-container-low border border-outline-variant rounded-xl px-3.5 py-2 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-hidden focus:border-primary transition-[color,background-color,border-color,opacity,transform] font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-on-surface mb-1">
              카테고리
            </label>
            <select
              value={category}
              onChange={(e) => onCategoryChange(e.target.value)}
              className="w-full bg-surface-container-low border border-outline-variant rounded-xl px-3.5 py-2 text-sm text-on-surface focus:outline-hidden focus:border-primary transition-[color,background-color,border-color,opacity,transform] font-medium"
            >
              {selectableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-on-surface mb-1">
              설명 (선택)
            </label>
            <textarea
              rows={2}
              placeholder="회의의 목적이나 아젠다를 적어주세요."
              value={description}
              onChange={(e) => onDescriptionChange(e.target.value)}
              className="w-full bg-surface-container-low border border-outline-variant rounded-xl px-3.5 py-2 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-hidden focus:border-primary transition-[color,background-color,border-color,opacity,transform] font-medium resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-outline-variant text-on-surface-variant hover:bg-surface-container text-xs font-semibold transition-colors cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold shadow-xs hover:opacity-90 transition-opacity cursor-pointer flex items-center gap-1.5"
            >
              <Plus size={14} />
              회의실 개설
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
