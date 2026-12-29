"use client";

import { useEffect } from "react";
import { Copy, Edit2, X } from "lucide-react";
import type { DatabaseDocument } from "../types";

interface DocumentInspectModalProps {
  collectionName: string;
  document: DatabaseDocument | null;
  onClose: () => void;
  onCopy: (text: string, label?: string) => void;
  onEdit: (doc: DatabaseDocument) => void;
}

export function DocumentInspectModal({
  collectionName,
  document,
  onClose,
  onCopy,
  onEdit,
}: DocumentInspectModalProps) {
  useEffect(() => {
    if (!document) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [document, onClose]);

  if (!document) return null;

  const formattedJson = JSON.stringify(document, null, 2);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-surface-container-lowest border border-outline-variant rounded-lg max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-outline-variant flex items-center justify-between">
          <div className="min-w-0">
            <h3 className="ui-section-title text-on-surface">문서 상세</h3>
            <p className="ui-caption text-on-surface-variant font-mono truncate">
              {collectionName} · {String(document._id || "")}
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

        <div className="p-5 overflow-y-auto flex-1">
          <pre className="p-3.5 rounded-md bg-surface-container-low border border-outline-variant text-xs font-mono text-on-surface overflow-x-auto leading-relaxed">
            {formattedJson}
          </pre>
        </div>

        <div className="px-5 py-3 border-t border-outline-variant flex items-center justify-between">
          <button
            type="button"
            onClick={() => onCopy(formattedJson, "문서 JSON")}
            className="ui-button px-3 py-1.5 rounded-md border border-outline-variant hover:bg-surface-container-low text-xs text-on-surface flex items-center gap-1.5 cursor-pointer"
          >
            <Copy size={13} />
            <span>JSON 복사</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(document);
              }}
              className="ui-button px-3.5 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Edit2 size={13} />
              <span>수정</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="ui-button px-3.5 py-1.5 rounded-md border border-outline-variant hover:bg-surface-container-low text-xs text-on-surface cursor-pointer"
            >
              닫기
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
