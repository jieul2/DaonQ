"use client";

import React from "react";
import { Eye, EyeOff, HelpCircle, X } from "lucide-react";

interface QuestionModalHeaderProps {
  editMode: boolean;
  targetId: string | null;
  isPreviewMode: boolean;
  onTogglePreview: () => void;
  onSetPreview: (preview: boolean) => void;
  onClose: () => void;
}

export function QuestionModalHeader({
  editMode,
  targetId,
  isPreviewMode,
  onTogglePreview,
  onSetPreview,
  onClose,
}: QuestionModalHeaderProps) {
  return (
    <>
      <div className="sticky top-0 z-10 flex justify-between items-center p-4 border-b border-outline-variant bg-surface-container-lowest gap-3">
        <div className="flex items-center gap-2 truncate">
          <h3 className="text-sm sm:text-base font-bold text-on-surface truncate">
            {editMode ? "문항 수정하기" : "새 문항 추가하기"}
          </h3>
          {targetId && (
            <span className="font-mono text-[11px] text-on-surface-variant bg-surface-container px-2 py-0.5 rounded border border-outline-variant/60 hidden sm:inline-block">
              ID: {targetId}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onTogglePreview}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer border ${
              isPreviewMode
                ? "bg-amber-500/20 text-amber-600 dark:text-amber-400 border-amber-500/40"
                : "bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 border-amber-500/25"
            }`}
          >
            {isPreviewMode ? <EyeOff size={13} /> : <Eye size={13} />}
            <span>{isPreviewMode ? "편집 모드로 돌아가기" : "미리보기"}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 bg-surface-container-low hover:bg-surface-container rounded-md transition-colors cursor-pointer text-on-surface-variant hover:text-on-surface"
            title="닫기"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="flex items-center border-b border-outline-variant bg-surface-container-low/40 px-5 pt-2 gap-2">
        <button
          type="button"
          onClick={() => onSetPreview(false)}
          className={`flex items-center gap-1.5 pb-2.5 px-3.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
            !isPreviewMode
              ? "border-primary text-primary"
              : "border-transparent text-on-surface-variant hover:text-on-surface"
          }`}
        >
          <HelpCircle size={14} />
          <span>문항 정보 편집</span>
        </button>
        <button
          type="button"
          onClick={() => onSetPreview(true)}
          className={`flex items-center gap-1.5 pb-2.5 px-3.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
            isPreviewMode
              ? "border-amber-500 text-amber-600 dark:text-amber-400"
              : "border-transparent text-on-surface-variant hover:text-on-surface"
          }`}
        >
          <Eye size={14} />
          <span>시험 응시 화면 미리보기</span>
        </button>
      </div>
    </>
  );
}
