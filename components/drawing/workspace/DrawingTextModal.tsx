"use client";

import { Dispatch, SetStateAction } from "react";
import { Type, X } from "lucide-react";
import { TextModalState } from "./useCanvasInteraction";

const FONT_SIZE_PRESETS = [16, 20, 28, 36];

interface DrawingTextModalProps {
  textModal: TextModalState;
  setTextModal: Dispatch<SetStateAction<TextModalState>>;
  onConfirm: () => void;
}

export function DrawingTextModal({
  textModal,
  setTextModal,
  onConfirm,
}: DrawingTextModalProps) {
  if (!textModal.isOpen) return null;

  const closeModal = () => setTextModal((prev) => ({ ...prev, isOpen: false }));

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-sm animate-in fade-in-50 zoom-in-95">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Type size={18} className="text-primary" />
            <h3 className="ui-card-title text-on-surface font-bold">텍스트 스탬프 추가</h3>
          </div>
          <button
            type="button"
            onClick={closeModal}
            className="text-on-surface-variant hover:text-on-surface"
            aria-label="닫기"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-3">
          <input
            type="text"
            value={textModal.text}
            onChange={(e) => setTextModal((prev) => ({ ...prev, text: e.target.value }))}
            autoFocus
            placeholder="캔버스에 새길 문구를 입력하세요..."
            className="w-full px-3 py-2 text-sm rounded-xl bg-surface-container-low border border-outline-variant focus:outline-none focus:ring-2 focus:ring-primary text-on-surface"
            onKeyDown={(e) => {
              if (e.key === "Enter") onConfirm();
              if (e.key === "Escape") closeModal();
            }}
          />

          <div className="flex items-center justify-between gap-2">
            <span className="ui-caption text-on-surface-variant">글자 크기</span>
            <div className="flex items-center gap-1.5">
              {FONT_SIZE_PRESETS.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setTextModal((prev) => ({ ...prev, fontSize: size }))}
                  className={`px-2 py-1 rounded-lg text-xs font-mono ${
                    textModal.fontSize === size
                      ? "bg-primary text-on-primary font-bold"
                      : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high"
                  }`}
                >
                  {size}px
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={closeModal}
            className="ui-button px-3.5 py-1.5 rounded-xl border border-outline-variant hover:bg-surface-container-high text-xs text-on-surface"
          >
            취소
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="ui-button px-4 py-1.5 rounded-xl bg-primary text-on-primary hover:bg-primary/90 text-xs font-semibold"
          >
            스탬프 삽입
          </button>
        </div>
      </div>
    </div>
  );
}
