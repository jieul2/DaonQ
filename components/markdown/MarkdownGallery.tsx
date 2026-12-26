"use client";

import React, { useMemo } from "react";
import {
  Plus,
  Search,
  FileText,
  Trash2,
  Download,
  Copy,
  ExternalLink,
  Clock,
  Share2,
  Users,
} from "lucide-react";
import { stripMarkdown } from "@/lib/markdown";
import {
  ContextMenu,
  type ContextMenuHeader,
  type ContextMenuSection,
} from "@/components/common/ContextMenu";
import { useContextMenu } from "@/lib/hooks/useContextMenu";
import { PageHeader } from "@/components/common/PageHeader";
import type { SavedMarkdownDoc } from "./types";

interface MarkdownGalleryProps {
  docs: SavedMarkdownDoc[];
  isLoading: boolean;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelectDoc: (id: string) => void;
  onCreateNew: () => void;
  onDuplicateDoc: (doc: SavedMarkdownDoc) => void;
  onDeleteDoc: (doc: SavedMarkdownDoc) => void;
  onDownloadDoc: (doc: SavedMarkdownDoc) => void;
  onShareDoc?: (doc: SavedMarkdownDoc) => void;
  hasLocalDraft?: boolean;
  onImportLocalDraft?: () => void;
}

export function MarkdownGallery({
  docs,
  isLoading,
  searchQuery,
  onSearchChange,
  onSelectDoc,
  onCreateNew,
  onDuplicateDoc,
  onDeleteDoc,
  onDownloadDoc,
  onShareDoc,
  hasLocalDraft,
  onImportLocalDraft,
}: MarkdownGalleryProps) {
  const { menuState, openContextMenu, closeContextMenu } =
    useContextMenu<SavedMarkdownDoc>();

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return docs;
    return docs.filter(
      (doc) =>
        doc.title.toLowerCase().includes(q) ||
        (doc.content || "").toLowerCase().includes(q)
    );
  }, [docs, searchQuery]);

  const formatDate = (iso?: string) => {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(
      d.getMinutes()
    ).padStart(2, "0")}`;
  };

  return (
    <div className="w-full space-y-5 pb-12">
      <PageHeader
        title="마크다운 스튜디오"
        subtitle="계정별로 안전하게 저장되는 마크다운 문서를 설계하고, 문법 Docs와 실시간 미리보기로 편집하세요."
        actions={
          <>
            {hasLocalDraft && onImportLocalDraft && (
              <button
                type="button"
                onClick={onImportLocalDraft}
                className="ui-button px-3 py-1.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface cursor-pointer shrink-0 whitespace-nowrap"
              >
                이전 임시 초안 가져오기
              </button>
            )}
            <button
              type="button"
              onClick={onCreateNew}
              className="ui-button flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Plus size={14} />
              <span>새 문서</span>
            </button>
          </>
        }
      />

      {/* 검색 바 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-surface-container-lowest border border-outline-variant rounded-xl p-3">
        <div className="relative flex-1 max-w-md">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="문서 제목 또는 내용 검색..."
            className="w-full pl-9 pr-3 py-1.5 bg-surface-container-low border border-outline-variant rounded-lg text-xs text-on-surface outline-hidden focus:border-primary"
          />
        </div>
        <span className="ui-caption text-on-surface-variant shrink-0">
          내 저장 문서 {filteredDocs.length}개
        </span>
      </div>

      {/* 문서 카드 그리드 */}
      {isLoading ? (
        <div className="p-12 text-center bg-surface-container-lowest border border-outline-variant rounded-xl ui-caption text-on-surface-variant">
          문서 목록을 불러오는 중...
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {/* 새 문서 점선 카드 */}
          <button
            type="button"
            onClick={onCreateNew}
            className="min-h-[176px] p-5 rounded-xl border border-dashed border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low hover:border-primary/60 flex flex-col items-center justify-center gap-2 transition-colors cursor-pointer group"
          >
            <div className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center group-hover:bg-primary/10 transition-colors">
              <Plus size={18} className="text-primary" />
            </div>
            <span className="ui-card-title text-on-surface group-hover:text-primary transition-colors">
              새 마크다운 문서 만들기
            </span>
            <span className="ui-caption text-on-surface-variant">
              문법 Docs · 실시간 미리보기
            </span>
          </button>

          {filteredDocs.map((doc) => {
            const preview = stripMarkdown(doc.content || "").slice(0, 120);
            return (
              <div
                key={doc._id}
                onClick={() => onSelectDoc(doc._id)}
                onContextMenu={(e) => openContextMenu(e, doc)}
                className="min-h-[176px] p-4 rounded-xl border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low hover:border-primary/50 flex flex-col justify-between gap-3 transition-colors cursor-pointer group"
              >
                <div className="space-y-2 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <FileText size={14} className="text-primary shrink-0" />
                      <h3 className="ui-card-title text-on-surface group-hover:text-primary transition-colors truncate">
                        {doc.title || "제목 없는 문서"}
                      </h3>
                      {doc.isSharedWithMe && (
                        <span className="ui-badge inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-primary/10 text-primary shrink-0">
                          <Users size={10} />
                          공유받음
                        </span>
                      )}
                    </div>
                    {!doc.isSharedWithMe && (
                      <div className="flex items-center gap-0.5 shrink-0">
                        {onShareDoc && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onShareDoc(doc);
                            }}
                            className="p-1 rounded text-on-surface-variant hover:text-primary hover:bg-surface-container opacity-70 group-hover:opacity-100 cursor-pointer transition-colors"
                            title="문서 공유"
                          >
                            <Share2 size={13} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteDoc(doc);
                          }}
                          className="p-1 rounded text-on-surface-variant hover:text-destructive hover:bg-destructive/10 opacity-70 group-hover:opacity-100 cursor-pointer transition-colors"
                          title="문서 삭제"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    )}
                  </div>

                  <p className="ui-caption text-on-surface-variant line-clamp-3 leading-relaxed break-words">
                    {preview || "내용이 비어 있습니다."}
                  </p>
                </div>

                <div className="pt-2.5 border-t border-outline-variant flex items-center justify-between gap-2 text-[11px] text-on-surface-variant">
                  <span className="inline-flex items-center gap-1 font-mono truncate">
                    <Clock size={11} />
                    {formatDate(doc.updatedAt || doc.createdAt)}
                  </span>
                  <span className="font-mono tabular-nums shrink-0">
                    {(doc.content || "").length}자
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ContextMenu
        isOpen={Boolean(menuState)}
        x={menuState?.x ?? 0}
        y={menuState?.y ?? 0}
        onClose={closeContextMenu}
        header={
          menuState?.data
            ? ({
                title: menuState.data.title || "제목 없는 문서",
                badge: `${(menuState.data.content || "").length}자`,
                subtitle: formatDate(menuState.data.updatedAt || menuState.data.createdAt),
              } satisfies ContextMenuHeader)
            : undefined
        }
        sections={
          (menuState?.data
            ? [
                {
                  id: "md-doc-actions",
                  items: [
                    {
                      id: "open-doc",
                      label: "문서 열기",
                      icon: <ExternalLink size={14} className="text-primary" />,
                      variant: "primary",
                      onClick: () => onSelectDoc(menuState.data._id),
                    },
                    {
                      id: "duplicate-doc",
                      label: "문서 복제",
                      icon: <Copy size={14} />,
                      onClick: () => onDuplicateDoc(menuState.data),
                    },
                    {
                      id: "download-doc",
                      label: ".md 파일 다운로드",
                      icon: <Download size={14} />,
                      onClick: () => onDownloadDoc(menuState.data),
                    },
                    {
                      id: "delete-doc",
                      label: "문서 삭제",
                      icon: <Trash2 size={14} />,
                      variant: "danger",
                      onClick: () => onDeleteDoc(menuState.data),
                    },
                  ],
                },
              ]
            : []) satisfies ContextMenuSection[]
        }
      />
    </div>
  );
}
