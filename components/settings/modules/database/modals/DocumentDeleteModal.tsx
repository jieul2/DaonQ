"use client";

import { useEffect } from "react";
import { Loader2 } from "lucide-react";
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
  useEffect(() => {
    if (!target.isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [target.isOpen, onClose]);

  if (!target.isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-surface-container-lowest border border-outline-variant rounded-lg max-w-md w-full p-5 space-y-4">
        <div className="space-y-0.5">
          <h3 className="ui-section-title text-on-surface">문서 삭제</h3>
          <p className="ui-caption text-on-surface-variant font-mono">{collectionName}</p>
        </div>

        <div className="p-3 rounded-md bg-surface-container-low border border-outline-variant text-xs space-y-1">
          <div className="text-on-surface-variant">삭제 대상 ID</div>
          <div className="font-mono text-on-surface font-medium break-all">{target.docId}</div>
          {target.summary && (
            <div className="text-on-surface-variant line-clamp-2 pt-0.5">{target.summary}</div>
          )}
        </div>

        <p className="ui-caption text-error">
          삭제한 문서는 복구할 수 없습니다.
        </p>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="ui-button px-3.5 py-1.5 rounded-md border border-outline-variant hover:bg-surface-container-low text-xs text-on-surface cursor-pointer"
          >
            취소
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className="ui-button px-3.5 py-1.5 rounded-md bg-error text-on-error hover:opacity-90 disabled:opacity-40 text-xs flex items-center gap-1.5 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={13} className="animate-spin" />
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
