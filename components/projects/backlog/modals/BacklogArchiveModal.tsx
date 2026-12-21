"use client";

import React from "react";
import Link from "next/link";
import { Archive, ArrowRight, CheckCheck, CheckCircle2, RotateCcw, Trash2, X } from "lucide-react";
import type { BacklogItem } from "@/lib/roadmapTypes";
import { ScrollArea } from "@/components/ui/ScrollArea";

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
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6 w-full max-w-2xl space-y-4 text-on-surface flex flex-col max-h-[85vh]">
        <div className="flex justify-between items-center border-b border-outline-variant pb-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Archive size={17} />
            </div>
            <div>
              <h3 className="font-semibold text-base sm:text-lg text-on-surface leading-tight">
                끝난 프로젝트 보관함
              </h3>
              <p className="text-sm text-on-surface-variant font-light mt-0.5">
                완료 처리되어 칸반 보드와 프로젝트 목록에서 보관된 항목들입니다.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary font-mono text-xs font-semibold">
              {items.length}개 보관됨
            </span>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded text-on-surface-variant hover:text-on-surface cursor-pointer"
              title="닫기"
            >
              <X size={17} />
            </button>
          </div>
        </div>

        <ScrollArea orientation="vertical" maxHeight="calc(85vh - 160px)" className="flex-1 pr-1">
          {items.length === 0 ? (
            <div className="py-16 text-center space-y-2 border border-dashed border-outline-variant rounded-lg">
              <div className="w-10 h-10 rounded-full bg-surface-container text-on-surface-variant flex items-center justify-center mx-auto">
                <CheckCheck size={20} />
              </div>
              <p className="text-sm font-medium text-on-surface">보관된 완료 프로젝트가 없습니다</p>
              <p className="text-xs text-on-surface-variant font-light">
                &apos;프로젝트 전환 완료&apos; 칸에서 [종료]를 누르면 여기에 정리 보관됩니다.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 bg-surface-container-low border border-outline-variant rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-primary/40 transition-colors"
                >
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded text-xs font-medium bg-surface-container text-primary border border-outline-variant flex items-center gap-1">
                        <CheckCircle2 size={12} />
                        <span>완료됨</span>
                      </span>
                      {item.completedAt && (
                        <span className="text-xs font-mono text-on-surface-variant font-light">
                          완료일: {item.completedAt}
                        </span>
                      )}
                      {item.tags.map((t) => (
                        <span
                          key={t}
                          className="text-xs px-1.5 py-0.5 rounded bg-surface-container text-on-surface-variant font-light"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                    <h4 className="font-bold text-base text-on-surface truncate">{item.title}</h4>
                    {item.description && (
                      <p className="text-sm text-on-surface-variant font-light line-clamp-2">
                        {item.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => onRestore(item)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-md bg-surface-container hover:bg-surface-container-high text-on-surface font-medium text-sm transition-colors cursor-pointer border border-outline-variant"
                      title="다시 프로젝트 진행 중으로 복원합니다"
                    >
                      <RotateCcw size={13} className="text-primary" />
                      <span>다시 진행하기</span>
                    </button>
                    <Link
                      href={`/projects?id=${item.id}`}
                      onClick={() => {
                        if (typeof window !== "undefined") {
                          localStorage.setItem("daonq_selected_project_id", item.id);
                        }
                        onClose();
                      }}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-md bg-primary text-on-primary font-medium text-sm hover:opacity-90 transition-opacity"
                      title="타임라인 로드맵 및 히스토리 보기"
                    >
                      <span>기록 보기</span>
                      <ArrowRight size={13} />
                    </Link>
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      className="p-1.5 text-on-surface-variant hover:text-destructive rounded-md cursor-pointer transition-colors"
                      title="영구 삭제"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>

        <div className="pt-3 border-t border-outline-variant flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-surface-container hover:bg-surface-container-high rounded-md font-medium text-sm cursor-pointer transition-colors text-on-surface"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}
