"use client";

import { AlertCircle, Check, Edit2, Loader2, Plus, X } from "lucide-react";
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
  if (!modalState.isOpen) return null;

  const isCreate = modalState.mode === "create";

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-md overflow-hidden animate-in fade-in-50 zoom-in-95">
        <div className="p-4 sm:p-5 border-b border-outline-variant flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                isCreate
                  ? "bg-primary/10 text-primary"
                  : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
              }`}
            >
              {isCreate ? <Plus size={18} /> : <Edit2 size={16} />}
            </div>
            <div>
              <h3 className="ui-card-title text-on-surface font-bold">
                {isCreate ? "새 문서 등록" : "문서 데이터 수정"}
              </h3>
              <p className="ui-caption text-on-surface-variant font-mono">
                컬렉션: {collectionName}
                {modalState.docId && ` · ID: ${modalState.docId}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-3 overflow-y-auto flex-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="ui-caption font-semibold text-on-surface">
                문서 스키마 데이터 (JSON)
              </span>
              {modalState.jsonError ? (
                <span className="ui-badge bg-error/15 text-error border border-error/30 flex items-center gap-1 px-2 py-0.5 rounded">
                  <AlertCircle size={12} />
                  <span>파싱 오류</span>
                </span>
              ) : (
                <span className="ui-badge bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 flex items-center gap-1 px-2 py-0.5 rounded">
                  <Check size={12} />
                  <span>유효한 JSON</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {isCreate && (
                <button
                  type="button"
                  onClick={onLoadTemplate}
                  className="ui-caption px-2.5 py-1 rounded-lg border border-outline-variant hover:bg-surface-container-high text-on-surface transition-colors"
                >
                  기본 템플릿 로드
                </button>
              )}
              <button
                type="button"
                onClick={onPrettify}
                className="ui-caption px-2.5 py-1 rounded-lg bg-surface-container-low border border-outline-variant hover:bg-surface-container-high text-on-surface transition-colors"
              >
                포맷 정리 (Beautify)
              </button>
            </div>
          </div>

          <div className="relative">
            <textarea
              value={modalState.jsonString}
              onChange={(e) => onJsonChange(e.target.value)}
              rows={16}
              className={`w-full p-3.5 rounded-xl font-mono text-xs leading-relaxed bg-surface-container-low border focus:outline-none transition-colors ${
                modalState.jsonError
                  ? "border-error focus:ring-2 focus:ring-error text-error"
                  : "border-outline-variant focus:ring-2 focus:ring-primary text-on-surface"
              }`}
              placeholder={'{\n  "title": "문서 제목"\n}'}
            />
          </div>

          {modalState.jsonError && (
            <div className="p-3 rounded-xl bg-error/10 border border-error/30 text-error text-xs flex items-start gap-2">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="font-semibold">JSON 구문 오류 발생</div>
                <div className="font-mono text-[11px] break-all">{modalState.jsonError}</div>
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-outline-variant bg-surface-container-low/50 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="ui-button px-4 py-2 rounded-xl border border-outline-variant hover:bg-surface-container-high text-on-surface text-xs"
          >
            취소
          </button>
          <button
            type="button"
            onClick={onSubmit}
            disabled={Boolean(modalState.jsonError) || isSubmitting}
            className="ui-button px-5 py-2 rounded-xl bg-primary text-on-primary hover:bg-primary/90 disabled:opacity-40 disabled:pointer-events-none transition-all text-xs font-semibold flex items-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>저장 처리 중...</span>
              </>
            ) : (
              <span>{isCreate ? "문서 생성 완료" : "변경사항 저장"}</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
