"use client";

import { Copy, Edit2, Eye, X } from "lucide-react";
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
  if (!document) return null;

  const formattedJson = JSON.stringify(document, null, 2);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-md overflow-hidden animate-in fade-in-50 zoom-in-95">
        <div className="p-4 sm:p-5 border-b border-outline-variant flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Eye size={16} />
            </div>
            <div>
              <h3 className="ui-card-title text-on-surface font-bold">문서 상세 (JSON)</h3>
              <p className="ui-caption text-on-surface-variant font-mono">
                {collectionName} · {String(document._id || "")}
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

        <div className="p-4 sm:p-5 overflow-y-auto flex-1">
          <pre className="p-4 rounded-xl bg-surface-container-low border border-outline-variant text-xs font-mono text-on-surface overflow-x-auto leading-relaxed">
            {formattedJson}
          </pre>
        </div>

        <div className="p-4 border-t border-outline-variant bg-surface-container-low/50 flex items-center justify-between">
          <button
            type="button"
            onClick={() => onCopy(formattedJson, "문서 JSON")}
            className="ui-button px-3.5 py-2 rounded-xl border border-outline-variant hover:bg-surface-container-high text-xs text-on-surface flex items-center gap-1.5"
          >
            <Copy size={14} />
            <span>JSON 복사</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(document);
              }}
              className="ui-button px-3.5 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold flex items-center gap-1.5"
            >
              <Edit2 size={14} />
              <span>이 문서 수정하기</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="ui-button px-4 py-2 rounded-xl bg-surface-container-high hover:bg-surface-container text-xs text-on-surface"
            >
              닫기
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
