"use client";

import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
import type { DeleteTargetDocState } from "../types";

interface DocumentDeleteModalProps {
  collectionName: string;
  target: DeleteTargetDocState;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function DocumentDeleteModal({
  collectionName,
  target,
  isSubmitting,
  onClose,
  onConfirm,
}: DocumentDeleteModalProps) {
  if (!target.isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl max-w-md w-full p-5 space-y-4 shadow-md animate-in fade-in-50 zoom-in-95">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-error/15 text-error flex items-center justify-center shrink-0">
            <Trash2 size={20} />
          </div>
          <div>
            <h3 className="ui-card-title text-on-surface font-bold">문서 삭제 확인</h3>
            <p className="ui-caption text-on-surface-variant font-mono">
              컬렉션: {collectionName}
            </p>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant text-xs space-y-1.5">
          <div className="text-on-surface-variant">삭제 대상 ID:</div>
          <div className="font-mono text-primary font-semibold break-all">{target.docId}</div>
          {target.summary && (
            <div className="text-on-surface line-clamp-2 mt-1">요약: {target.summary}</div>
          )}
        </div>

        <div className="flex items-start gap-2 ui-caption text-error font-medium">
          <AlertTriangle size={15} className="shrink-0 mt-0.5" />
          <span>
            이 작업은 되돌릴 수 없습니다. MongoDB 컬렉션에서 해당 문서가 영구적으로 삭제됩니다.
          </span>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="ui-button px-4 py-2 rounded-xl border border-outline-variant hover:bg-surface-container-high text-xs text-on-surface"
          >
            취소
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className="ui-button px-4 py-2 rounded-xl bg-error text-on-error hover:bg-error/90 disabled:opacity-40 transition-all text-xs font-semibold flex items-center gap-1.5"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>삭제 중...</span>
              </>
            ) : (
              <span>영구 삭제</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
