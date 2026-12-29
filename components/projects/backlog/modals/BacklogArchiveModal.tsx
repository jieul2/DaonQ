"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { ArrowRight, RotateCcw, Trash2, X } from "lucide-react";
import type { BacklogItem } from "@/lib/roadmapTypes";

interface BacklogArchiveModalProps {
  isOpen: boolean;
  items: BacklogItem[];
  onClose: () => void;
  onRestore: (item: BacklogItem) => void;
  onDelete: (id: string) => void;
}

export function BacklogArchiveModal({
  isOpen,
  items,
  onClose,
  onRestore,
  onDelete,
}: BacklogArchiveModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[82vh] rounded-xl border border-outline-variant bg-surface-container-lowest shadow-md flex flex-col text-on-surface overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 헤더 */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-outline-variant shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <h3 className="text-base font-semibold text-on-surface truncate">끝난 보관함</h3>
            <span className="px-1.5 py-0.5 rounded bg-surface-container text-on-surface-variant text-[11px] tabular-nums shrink-0">
              {items.length}개
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1.5 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low cursor-pointer transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* 목록 */}
        <div className="flex-1 overflow-y-auto">
          {items.length === 0 ? (
            <div className="py-16 px-6 text-center text-sm text-on-surface-variant">
              보관된 완료 항목이 없습니다.
            </div>
          ) : (
            <ul className="divide-y divide-outline-variant">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-surface-container-low/60 transition-colors"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium text-on-surface truncate">
                        {item.title}
                      </span>
                      {item.completedAt && (
                        <span className="text-[11px] text-on-surface-variant tabular-nums shrink-0">
                          완료 {item.completedAt.slice(0, 10)}
                        </span>
                      )}
                    </div>
                    {item.description && (
                      <p className="text-xs text-on-surface-variant line-clamp-1">
                        {item.description}
                      </p>
                    )}
                    {item.tags.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {item.tags.slice(0, 3).map((t) => (
                          <span
                            key={t}
                            className="text-[11px] px-1.5 py-0.5 rounded bg-surface-container text-on-surface-variant"
                          >
                            #{t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => onRestore(item)}
                      className="ui-button inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface cursor-pointer"
                    >
                      <RotateCcw size={12} />
                      <span>복원</span>
                    </button>
                    <Link
                      href={`/projects?id=${encodeURIComponent(item.id)}`}
                      onClick={onClose}
                      className="ui-button inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-primary/10 hover:bg-primary/20 text-primary"
                    >
                      <span>로드맵</span>
                      <ArrowRight size={12} />
                    </Link>
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      aria-label="영구 삭제"
                      title="영구 삭제"
                      className="p-1.5 rounded-md text-on-surface-variant hover:text-error hover:bg-error/10 cursor-pointer transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* 푸터 */}
        <div className="px-5 py-3 border-t border-outline-variant flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="ui-button px-3.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface cursor-pointer"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}
