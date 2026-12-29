"use client";

import { Copy, Edit2, Eye, Trash2 } from "lucide-react";
import type { DatabaseDocument } from "./types";

interface DocumentTableViewProps {
  documents: DatabaseDocument[];
  displayColumns: string[];
  onCopy: (text: string, label?: string) => void;
  onInspect: (doc: DatabaseDocument) => void;
  onEdit: (doc: DatabaseDocument) => void;
  onDelete: (doc: DatabaseDocument) => void;
}

function formatCellValue(val: unknown): string {
  if (val === null || val === undefined) return "-";
  if (typeof val === "boolean") return val ? "True" : "False";
  if (typeof val === "object") return JSON.stringify(val);
  return String(val);
}

export function DocumentTableView({
  documents,
  displayColumns,
  onCopy,
  onInspect,
  onEdit,
  onDelete,
}: DocumentTableViewProps) {
  return (
    <div className="border-y border-outline-variant bg-surface-container-lowest overflow-x-auto">
      <table className="w-full text-left border-collapse text-xs">
        <thead className="border-b border-outline-variant text-on-surface-variant">
          <tr>
            <th className="py-2.5 px-3 w-32 font-medium">ID</th>
            {displayColumns.map((col) => (
              <th key={col} className="py-2.5 px-3 capitalize font-medium">
                {col}
              </th>
            ))}
            <th className="py-2.5 px-3 text-right w-24 font-medium">관리</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-outline-variant/60">
          {documents.map((doc, idx) => {
            const docId = String(doc._id || idx);
            return (
              <tr key={docId} className="hover:bg-surface-container-low/60 transition-colors">
                <td className="py-2 px-3 font-mono text-on-surface-variant">
                  <div className="flex items-center gap-1">
                    <span className="truncate max-w-[84px]">{docId}</span>
                    <button
                      type="button"
                      onClick={() => onCopy(docId, "Document ID")}
                      className="p-1 hover:text-primary transition-colors cursor-pointer"
                      title="ID 복사"
                      aria-label="ID 복사"
                    >
                      <Copy size={11} />
                    </button>
                  </div>
                </td>

                {displayColumns.map((col) => {
                  const formatted = formatCellValue(doc[col]);
                  return (
                    <td
                      key={col}
                      className="py-2 px-3 text-on-surface max-w-[180px] truncate"
                      title={formatted}
                    >
                      {col === "status" || col === "role" || col === "isActive" ? (
                        <span className="ui-badge bg-surface-container-low border border-outline-variant px-1.5 py-0.5 rounded text-[11px]">
                          {formatted}
                        </span>
                      ) : (
                        formatted
                      )}
                    </td>
                  );
                })}

                <td className="py-2 px-3 text-right">
                  <div className="flex items-center justify-end gap-0.5">
                    <button
                      type="button"
                      onClick={() => onInspect(doc)}
                      className="p-1.5 rounded-md hover:bg-surface-container-low text-on-surface-variant hover:text-primary transition-colors cursor-pointer"
                      title="상세 보기"
                      aria-label="상세 보기"
                    >
                      <Eye size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(doc)}
                      className="p-1.5 rounded-md hover:bg-surface-container-low text-on-surface-variant hover:text-primary transition-colors cursor-pointer"
                      title="수정"
                      aria-label="수정"
                    >
                      <Edit2 size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(doc)}
                      className="p-1.5 rounded-md hover:bg-error/10 text-on-surface-variant hover:text-error transition-colors cursor-pointer"
                      title="삭제"
                      aria-label="삭제"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
