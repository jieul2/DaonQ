"use client";

import { useEffect } from "react";
import { AlertCircle, Loader2, X } from "lucide-react";
import type { EditDocModalState } from "../types";

interface DocumentEditModalProps {
  collectionName: string;
  modalState: EditDocModalState;
  isSubmitting: boolean;
  onClose: () => void;
  onJsonChange: (value: string) => void;
  onLoadTemplate: () => void;
  onPrettify: () => void;
  onSubmit: () => void;
}

export function DocumentEditModal({
  collectionName,
  modalState,
  isSubmitting,
  onClose,
  onJsonChange,
  onLoadTemplate,
  onPrettify,
  onSubmit,
}: DocumentEditModalProps) {
  useEffect(() => {
    if (!modalState.isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalState.isOpen, onClose]);

  if (!modalState.isOpen) return null;

  const isCreate = modalState.mode === "create";

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-surface-container-lowest border border-outline-variant rounded-lg max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-outline-variant flex items-center justify-between">
          <div className="min-w-0">
            <h3 className="ui-section-title text-on-surface">
              {isCreate ? "새 문서 등록" : "문서 수정"}
            </h3>
            <p className="ui-caption text-on-surface-variant font-mono truncate">
              {collectionName}
              {modalState.docId ? ` · ${modalState.docId}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low cursor-pointer"
            aria-label="닫기"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 space-y-3 overflow-y-auto flex-1">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="ui-caption font-medium text-on-surface">JSON</span>
              {modalState.jsonError ? (
                <span className="ui-badge text-error">구문 오류</span>
              ) : (
                <span className="ui-badge text-emerald-600 dark:text-emerald-400">유효함</span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {isCreate && (
                <button
                  type="button"
                  onClick={onLoadTemplate}
                  className="ui-caption px-2.5 py-1 rounded-md border border-outline-variant hover:bg-surface-container-low text-on-surface cursor-pointer"
                >
                  기본 템플릿
                </button>
              )}
              <button
                type="button"
                onClick={onPrettify}
                className="ui-caption px-2.5 py-1 rounded-md border border-outline-variant hover:bg-surface-container-low text-on-surface cursor-pointer"
              >
                정렬
              </button>
            </div>
          </div>

          <textarea
            value={modalState.jsonString}
            onChange={(e) => onJsonChange(e.target.value)}
            rows={16}
            className={`w-full p-3 rounded-md font-mono text-xs leading-relaxed bg-surface-container-low border focus:outline-none focus-visible:ring-2 ${
              modalState.jsonError
                ? "border-error focus-visible:ring-error/40 text-error"
                : "border-outline-variant focus-visible:ring-primary/40 text-on-surface"
            }`}
            placeholder={'{\n  "title": "문서 제목"\n}'}
          />

          {modalState.jsonError && (
            <div className="p-2.5 rounded-md bg-error/10 border border-error/25 text-error text-xs flex items-start gap-2">
              <AlertCircle size={14} className="shrink-0 mt-0.5" />
              <div className="font-mono text-[11px] break-all">{modalState.jsonError}</div>
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-outline-variant flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="ui-button px-3.5 py-1.5 rounded-md border border-outline-variant hover:bg-surface-container-low text-on-surface text-xs cursor-pointer"
          >
            취소
          </button>
          <button
            type="button"
            onClick={onSubmit}
            disabled={Boolean(modalState.jsonError) || isSubmitting}
            className="ui-button px-4 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 disabled:opacity-40 text-xs flex items-center gap-1.5 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={13} className="animate-spin" />
                <span>저장 중...</span>
              </>
            ) : (
              <span>{isCreate ? "등록" : "저장"}</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
