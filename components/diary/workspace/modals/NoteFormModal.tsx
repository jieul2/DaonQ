"use client";

import React from "react";
import { X } from "lucide-react";

interface NoteFormModalProps {
  isEditing: boolean;
  folders: string[];
  noteFolder: string;
  onFolderChange: (folder: string) => void;
  noteCustomFolder: string;
  onCustomFolderChange: (folder: string) => void;
  noteTitle: string;
  onTitleChange: (title: string) => void;
  noteTagInput: string;
  onTagInputChange: (value: string) => void;
  noteTags: string[];
  onAddTag: () => void;
  onRemoveTag: (index: number) => void;
  noteContent: string;
  onContentChange: (content: string) => void;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function NoteFormModal({
  isEditing,
  folders,
  noteFolder,
  onFolderChange,
  noteCustomFolder,
  onCustomFolderChange,
  noteTitle,
  onTitleChange,
  noteTagInput,
  onTagInputChange,
  noteTags,
  onAddTag,
  onRemoveTag,
  noteContent,
  onContentChange,
  isSubmitting,
  onClose,
  onSubmit,
}: NoteFormModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-lg bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm p-5 sm:p-6 flex flex-col gap-4 text-on-surface">
        <div className="flex items-center justify-between border-b border-outline-variant pb-3">
          <span className="font-semibold text-base text-on-surface">
            {isEditing ? "지식노트 수정" : "새 지식노트 작성"}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md hover:bg-surface-container text-on-surface-variant cursor-pointer transition-colors"
            aria-label="모달 닫기"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="flex flex-col gap-3.5 text-xs sm:text-sm">
          <div className="flex flex-col gap-1">
            <label className="font-semibold text-on-surface text-xs">폴더 선택</label>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={noteFolder}
                onChange={(e) => onFolderChange(e.target.value)}
                className="bg-surface-container-low p-2 rounded-md border border-outline-variant text-on-surface focus:outline-none focus:border-primary font-medium text-xs sm:text-sm"
              >
                {folders
                  .filter((f) => f !== "전체")
                  .map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                <option value="__new__">+ 새 폴더 직접 입력</option>
              </select>

              {noteFolder === "__new__" && (
                <input
                  type="text"
                  placeholder="새 폴더 이름"
                  value={noteCustomFolder}
                  onChange={(e) => onCustomFolderChange(e.target.value)}
                  className="bg-surface-container-low p-2 rounded-md border border-outline-variant text-on-surface focus:outline-none focus:border-primary font-medium text-xs sm:text-sm"
                  required
                />
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-semibold text-on-surface text-xs">노트 제목</label>
            <input
              type="text"
              required
              placeholder="예: JavaScript 비동기 처리 핵심 요약"
              value={noteTitle}
              onChange={(e) => onTitleChange(e.target.value)}
              className="bg-surface-container-low p-2 rounded-md border border-outline-variant text-on-surface focus:outline-none focus:border-primary font-medium text-xs sm:text-sm"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-semibold text-on-surface text-xs">태그 (선택)</label>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                placeholder="태그 입력 후 Enter 또는 추가 버튼"
                value={noteTagInput}
                onChange={(e) => onTagInputChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    onAddTag();
                  }
                }}
                className="flex-1 bg-surface-container-low p-2 rounded-md border border-outline-variant text-on-surface focus:outline-none focus:border-primary font-medium text-xs sm:text-sm"
              />
              <button
                type="button"
                onClick={onAddTag}
                className="px-3 py-2 rounded-md bg-surface-container-high hover:bg-surface-container text-on-surface text-xs font-semibold border border-outline-variant cursor-pointer"
              >
                추가
              </button>
            </div>
            {noteTags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1.5">
                {noteTags.map((tag, idx) => (
                  <span
                    key={`${tag}-${idx}`}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20 text-xs font-medium"
                  >
                    #{tag}
                    <button
                      type="button"
                      onClick={() => onRemoveTag(idx)}
                      className="hover:text-error cursor-pointer"
                      aria-label={`${tag} 태그 삭제`}
                    >
                      <X size={10} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-semibold text-on-surface text-xs">노트 내용</label>
            <textarea
              required
              rows={8}
              placeholder="기록하고 싶은 지식, 아이디어, 정리한 내용이나 마크다운 메모를 자유롭게 입력하세요..."
              value={noteContent}
              onChange={(e) => onContentChange(e.target.value)}
              className="bg-surface-container-low p-2.5 rounded-md border border-outline-variant text-on-surface focus:outline-none focus:border-primary resize-none font-normal leading-relaxed text-xs sm:text-sm"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-outline-variant">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-md text-on-surface-variant hover:bg-surface-container font-medium text-xs cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-1.5 rounded-md bg-primary text-on-primary font-bold text-xs hover:opacity-90 disabled:opacity-50 shadow-xs cursor-pointer"
            >
              {isSubmitting ? "저장 중..." : isEditing ? "수정 완료" : "노트 저장"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
