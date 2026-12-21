"use client";

import { Copy, Edit2, Eye, Trash2 } from "lucide-react";
import type { DatabaseDocument } from "./types";

interface DocumentCardViewProps {
  documents: DatabaseDocument[];
  onCopy: (text: string, label?: string) => void;
  onInspect: (doc: DatabaseDocument) => void;
  onEdit: (doc: DatabaseDocument) => void;
  onDelete: (doc: DatabaseDocument) => void;
}

export function DocumentCardView({
  documents,
  onCopy,
  onInspect,
  onEdit,
  onDelete,
}: DocumentCardViewProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
      {documents.map((doc, idx) => {
        const docId = String(doc._id || idx);
        const titleVal = doc.title || doc.name || doc.subject || doc.email || `문서 #${idx + 1}`;
        const formattedJson = JSON.stringify(doc, null, 2);

        return (
          <div
            key={docId}
            className="bg-surface-container-low border border-outline-variant rounded-xl p-4 space-y-3 hover:border-primary/50 transition-all flex flex-col justify-between"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs text-primary font-medium truncate">{docId}</span>
                <button
                  type="button"
                  onClick={() => onCopy(formattedJson, "문서 JSON")}
                  className="text-on-surface-variant hover:text-primary p-1"
                  title="JSON 전체 복사"
                >
                  <Copy size={13} />
                </button>
              </div>

              <h4 className="ui-card-title text-on-surface font-semibold line-clamp-1">
                {String(titleVal)}
              </h4>

              <pre className="bg-surface-container-lowest border border-outline-variant/60 rounded-lg p-2.5 text-[11px] font-mono text-on-surface-variant overflow-x-auto max-h-32">
                {formattedJson}
              </pre>
            </div>

            <div className="pt-2 border-t border-outline-variant/60 flex items-center justify-between gap-2">
              <span className="ui-caption text-on-surface-variant font-mono">
                {doc.createdAt ? new Date(String(doc.createdAt)).toLocaleDateString() : "No Date"}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onInspect(doc)}
                  className="ui-button px-2.5 py-1 rounded-lg bg-surface-container hover:bg-surface-container-high text-xs text-on-surface flex items-center gap-1"
                >
                  <Eye size={13} />
                  <span>상세</span>
                </button>
                <button
                  type="button"
                  onClick={() => onEdit(doc)}
                  className="ui-button px-2.5 py-1 rounded-lg bg-surface-container hover:bg-surface-container-high text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1"
                >
                  <Edit2 size={13} />
                  <span>수정</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(doc)}
                  className="ui-button px-2.5 py-1 rounded-lg bg-error/10 hover:bg-error/20 text-xs text-error flex items-center gap-1"
                >
                  <Trash2 size={13} />
                  <span>삭제</span>
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
