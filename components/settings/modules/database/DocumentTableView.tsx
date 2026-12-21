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
    <div className="border border-outline-variant rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="bg-surface-container-high/60 border-b border-outline-variant text-on-surface-variant font-semibold">
            <tr>
              <th className="py-2.5 px-3 w-36">Document ID</th>
              {displayColumns.map((col) => (
                <th key={col} className="py-2.5 px-3 capitalize">
                  {col}
                </th>
              ))}
              <th className="py-2.5 px-3 text-right w-28">관리 (CRUD)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/60">
            {documents.map((doc, idx) => {
              const docId = String(doc._id || idx);
              return (
                <tr key={docId} className="hover:bg-surface-container-low transition-colors">
                  <td className="py-2.5 px-3 font-mono text-on-surface-variant">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate max-w-[90px]">{docId}</span>
                      <button
                        type="button"
                        onClick={() => onCopy(docId, "Document ID")}
                        className="p-1 hover:text-primary transition-colors"
                        title="ID 복사"
                      >
                        <Copy size={12} />
                      </button>
                    </div>
                  </td>

                  {displayColumns.map((col) => {
                    const formatted = formatCellValue(doc[col]);
                    return (
                      <td
                        key={col}
                        className="py-2.5 px-3 text-on-surface max-w-[180px] truncate"
                        title={formatted}
                      >
                        {col === "status" || col === "role" || col === "isActive" ? (
                          <span className="ui-badge bg-surface-container-high px-1.5 py-0.5 rounded text-[11px] font-mono">
                            {formatted}
                          </span>
                        ) : (
                          formatted
                        )}
                      </td>
                    );
                  })}

                  <td className="py-2.5 px-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => onInspect(doc)}
                        className="p-1.5 rounded-lg hover:bg-surface-container-high text-on-surface-variant hover:text-primary transition-colors"
                        title="상세 및 JSON 조회"
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEdit(doc)}
                        className="p-1.5 rounded-lg hover:bg-surface-container-high text-on-surface-variant hover:text-emerald-600 transition-colors"
                        title="문서 수정"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(doc)}
                        className="p-1.5 rounded-lg hover:bg-error/15 text-on-surface-variant hover:text-error transition-colors"
                        title="문서 삭제"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
