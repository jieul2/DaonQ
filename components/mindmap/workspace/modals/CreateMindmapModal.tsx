"use client";

import React from "react";
import { Network, Plus, X } from "lucide-react";

interface CreateMindmapModalProps {
  isOpen: boolean;
  titleInput: string;
  onChangeTitle: (value: string) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function CreateMindmapModal({
  isOpen,
  titleInput,
  onChangeTitle,
  onClose,
  onSubmit,
}: CreateMindmapModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-lg w-full max-w-md p-6 shadow-md animate-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-4 border-b border-outline-variant">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Network size={18} />
            </div>
            <div>
              <h3 className="ui-section-title">새 마인드맵 개설</h3>
              <p className="ui-caption">새 마인드맵 캔버스를 만듭니다.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
            aria-label="닫기"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="flex flex-col gap-4 mt-4">
          <div>
            <label className="block text-xs font-bold text-on-surface mb-1">
              마인드맵 제목 <span className="text-primary">*</span>
            </label>
            <input
              type="text"
              placeholder="예: 2026 하반기 신규 서비스 아키텍처"
              value={titleInput}
              onChange={(e) => onChangeTitle(e.target.value)}
              required
              autoFocus
              className="w-full bg-surface-container-low border border-outline-variant rounded-xl px-3.5 py-2 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-hidden focus:border-primary transition-[color,background-color,border-color,opacity,transform] font-medium"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-outline-variant">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-outline-variant text-on-surface-variant hover:bg-surface-container text-xs font-semibold cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-90 cursor-pointer flex items-center gap-1.5"
            >
              <Plus size={14} />
              마인드맵 개설
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
