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
    <div className="divide-y divide-outline-variant border-y border-outline-variant">
      {documents.map((doc, idx) => {
        const docId = String(doc._id || idx);
        const titleVal = doc.title || doc.name || doc.subject || doc.email || `문서 #${idx + 1}`;
        const formattedJson = JSON.stringify(doc, null, 2);

        return (
          <div key={docId} className="py-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0 flex items-center gap-2">
                <h4 className="ui-card-title text-on-surface truncate">{String(titleVal)}</h4>
                <span className="font-mono text-[11px] text-on-surface-variant truncate hidden sm:inline">
                  {docId}
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onCopy(formattedJson, "문서 JSON")}
                  className="p-1.5 rounded-md text-on-surface-variant hover:text-primary hover:bg-surface-container-low cursor-pointer"
                  title="JSON 복사"
                  aria-label="JSON 복사"
                >
                  <Copy size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => onInspect(doc)}
                  className="p-1.5 rounded-md text-on-surface-variant hover:text-primary hover:bg-surface-container-low cursor-pointer"
                  title="상세 보기"
                  aria-label="상세 보기"
                >
                  <Eye size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => onEdit(doc)}
                  className="p-1.5 rounded-md text-on-surface-variant hover:text-primary hover:bg-surface-container-low cursor-pointer"
                  title="수정"
                  aria-label="수정"
                >
                  <Edit2 size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(doc)}
                  className="p-1.5 rounded-md text-on-surface-variant hover:text-error hover:bg-error/10 cursor-pointer"
                  title="삭제"
                  aria-label="삭제"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>

            <pre className="bg-surface-container-low border border-outline-variant/60 rounded-md p-2.5 text-[11px] font-mono text-on-surface-variant overflow-x-auto max-h-36">
              {formattedJson}
            </pre>

            <div className="ui-caption text-on-surface-variant tabular-nums">
              {doc.createdAt
                ? new Date(String(doc.createdAt)).toLocaleDateString("ko-KR")
                : "날짜 없음"}
            </div>
          </div>
        );
      })}
    </div>
  );
}
