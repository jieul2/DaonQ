"use client";

import React, { useEffect } from "react";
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
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[88vh] bg-surface-container-lowest border border-outline-variant rounded-xl shadow-md p-5 flex flex-col gap-4 text-on-surface overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-outline-variant pb-3">
          <h3 className="text-base font-semibold text-on-surface">
            {isEditing ? "지식노트 수정" : "새 지식노트"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md hover:bg-surface-container-low text-on-surface-variant hover:text-on-surface cursor-pointer"
            aria-label="닫기"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="flex flex-col gap-3.5 text-sm">
          <div>
            <label
              htmlFor="note-folder"
              className="block text-xs font-medium text-on-surface-variant mb-1"
            >
              폴더
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                id="note-folder"
                value={noteFolder}
                onChange={(e) => onFolderChange(e.target.value)}
                className="bg-surface-container-low px-2.5 py-2 rounded-md border border-outline-variant text-sm text-on-surface focus:outline-none focus:border-primary cursor-pointer"
              >
                {folders
                  .filter((f) => f !== "전체")
                  .map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                <option value="__new__">+ 새 폴더</option>
              </select>

              {noteFolder === "__new__" && (
                <input
                  type="text"
                  placeholder="폴더 이름"
                  value={noteCustomFolder}
                  onChange={(e) => onCustomFolderChange(e.target.value)}
                  className="bg-surface-container-low px-3 py-2 rounded-md border border-outline-variant text-sm text-on-surface focus:outline-none focus:border-primary"
                  required
                />
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="note-title"
              className="block text-xs font-medium text-on-surface-variant mb-1"
            >
              제목
            </label>
            <input
              id="note-title"
              type="text"
              required
              autoFocus
              placeholder="노트 제목"
              value={noteTitle}
              onChange={(e) => onTitleChange(e.target.value)}
              className="w-full bg-surface-container-low px-3 py-2 rounded-md border border-outline-variant text-sm text-on-surface focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
            />
          </div>

          <div>
            <label
              htmlFor="note-tag"
              className="block text-xs font-medium text-on-surface-variant mb-1"
            >
              태그 (선택)
            </label>
            <div className="flex items-center gap-1.5">
              <input
                id="note-tag"
                type="text"
                placeholder="태그 입력 후 Enter"
                value={noteTagInput}
                onChange={(e) => onTagInputChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    onAddTag();
                  }
                }}
                className="flex-1 bg-surface-container-low px-3 py-2 rounded-md border border-outline-variant text-sm text-on-surface focus:outline-none focus:border-primary"
              />
              <button
                type="button"
                onClick={onAddTag}
                className="ui-button px-3 py-2 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface cursor-pointer"
              >
                추가
              </button>
            </div>
            {noteTags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-2">
                {noteTags.map((tag, idx) => (
                  <span
                    key={`${tag}-${idx}`}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-surface-container text-on-surface-variant text-xs"
                  >
                    #{tag}
                    <button
                      type="button"
                      onClick={() => onRemoveTag(idx)}
                      className="hover:text-error cursor-pointer"
                      aria-label={`${tag} 삭제`}
                    >
                      <X size={10} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="note-content"
                className="text-xs font-medium text-on-surface-variant"
              >
                내용
              </label>
              <span className="text-[11px] text-on-surface-variant">마크다운 지원</span>
            </div>
            <textarea
              id="note-content"
              required
              rows={8}
              placeholder="정리할 내용"
              value={noteContent}
              onChange={(e) => onContentChange(e.target.value)}
              className="w-full bg-surface-container-low px-3 py-2 rounded-md border border-outline-variant text-sm text-on-surface leading-7 focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30 resize-y"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-outline-variant">
            <button
              type="button"
              onClick={onClose}
              className="ui-button px-3.5 py-2 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="ui-button px-4 py-2 rounded-md bg-primary text-on-primary hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? "저장 중..." : isEditing ? "수정 완료" : "저장"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
