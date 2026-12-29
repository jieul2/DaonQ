"use client";

import React, { useMemo, useState } from "react";
import {
  Plus,
  Search,
  Trash2,
  Download,
  Copy,
  ExternalLink,
  Share2,
  Users,
  X,
} from "lucide-react";
import { stripMarkdown } from "@/lib/markdown";
import {
  ContextMenu,
  type ContextMenuHeader,
  type ContextMenuSection,
} from "@/components/common/ContextMenu";
import { useContextMenu } from "@/lib/hooks/useContextMenu";
import { PageHeader } from "@/components/common/PageHeader";
import { Pagination } from "@/components/common/Pagination";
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

const PAGE_SIZE = 10;

function DocThumbnail() {
  return (
    <div
      aria-hidden="true"
      className="w-14 h-11 rounded-md border border-outline-variant bg-surface-container-low p-2 flex flex-col justify-center gap-1 shrink-0"
    >
      <div className="h-1 w-6 rounded-full bg-primary/70" />
      <div className="h-1 w-9 rounded-full bg-outline-variant" />
      <div className="h-1 w-7 rounded-full bg-outline-variant/80" />
      <div className="h-1 w-8 rounded-full bg-outline-variant/60" />
    </div>
  );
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
  const [currentPage, setCurrentPage] = useState(1);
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

  const totalPages = Math.max(1, Math.ceil(filteredDocs.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedDocs = useMemo(
    () => filteredDocs.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredDocs, safePage]
  );

  const handleSearch = (value: string) => {
    onSearchChange(value);
    setCurrentPage(1);
  };

  const formatDate = (iso?: string) => {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(
      d.getDate()
    ).padStart(2, "0")}`;
  };

  return (
    <div className="w-full space-y-4 pb-12">
      <PageHeader
        title="마크다운 스튜디오"
        badge={`${filteredDocs.length}개`}
        actions={
          <>
            <div className="relative w-44 sm:w-56 shrink-0">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="제목·내용 검색"
                aria-label="문서 제목 또는 내용 검색"
                className="w-full bg-surface-container-lowest border border-outline-variant rounded-md pl-8 pr-7 py-1.5 text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => handleSearch("")}
                  aria-label="검색어 지우기"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface cursor-pointer"
                >
                  <X size={12} />
                </button>
              )}
            </div>
            {hasLocalDraft && onImportLocalDraft && (
              <button
                type="button"
                onClick={onImportLocalDraft}
                className="ui-button px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface cursor-pointer shrink-0 whitespace-nowrap"
              >
                초안 가져오기
              </button>
            )}
            <button
              type="button"
              onClick={onCreateNew}
              className="ui-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Plus size={14} />
              <span>새 문서</span>
            </button>
          </>
        }
      />

      {isLoading ? (
        <div className="p-12 text-center bg-surface-container-lowest border border-outline-variant rounded-lg ui-caption text-on-surface-variant">
          문서 목록을 불러오는 중...
        </div>
      ) : filteredDocs.length === 0 ? (
        <div className="rounded-lg border border-dashed border-outline-variant bg-surface-container-lowest px-6 py-16 text-center space-y-2">
          <p className="text-sm font-medium text-on-surface">
            {searchQuery.trim() ? "검색 결과가 없습니다." : "저장된 문서가 없습니다."}
          </p>
          {searchQuery.trim() ? (
            <button
              type="button"
              onClick={() => handleSearch("")}
              className="ui-button px-3 py-1.5 rounded-md border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low cursor-pointer"
            >
              검색 초기화
            </button>
          ) : (
            <button
              type="button"
              onClick={onCreateNew}
              className="ui-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer"
            >
              <Plus size={14} />
              <span>첫 문서 만들기</span>
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-lg border border-outline-variant bg-surface-container-lowest divide-y divide-outline-variant overflow-hidden">
          {pagedDocs.map((doc) => {
            const preview = stripMarkdown(doc.content || "").slice(0, 110);
            return (
              <div
                key={doc._id}
                onClick={() => onSelectDoc(doc._id)}
                onContextMenu={(e) => openContextMenu(e, doc)}
                className="group flex items-center gap-3.5 px-4 py-3 hover:bg-surface-container-low transition-colors cursor-pointer"
              >
                <DocThumbnail />

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <h3 className="text-sm font-medium text-on-surface group-hover:text-primary truncate transition-colors">
                      {doc.title || "제목 없는 문서"}
                    </h3>
                    {doc.isSharedWithMe && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[11px] shrink-0">
                        <Users size={10} />
                        공유받음
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-on-surface-variant truncate mt-0.5">
                    {preview || "내용 없음"}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="hidden sm:inline text-xs text-on-surface-variant tabular-nums">
                    {(doc.content || "").length.toLocaleString()}자
                  </span>
                  <span className="hidden md:inline text-xs text-on-surface-variant tabular-nums">
                    {formatDate(doc.updatedAt || doc.createdAt)}
                  </span>
                  {!doc.isSharedWithMe && (
                    <div className="flex items-center gap-0.5">
                      {onShareDoc && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onShareDoc(doc);
                          }}
                          className="p-1.5 rounded-md text-on-surface-variant hover:text-primary hover:bg-surface-container cursor-pointer transition-colors"
                          title="문서 공유"
                          aria-label="문서 공유"
                        >
                          <Share2 size={14} />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteDoc(doc);
                        }}
                        className="p-1.5 rounded-md text-on-surface-variant hover:text-error hover:bg-error/10 cursor-pointer transition-colors"
                        title="문서 삭제"
                        aria-label="문서 삭제"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Pagination
        currentPage={safePage}
        totalItems={filteredDocs.length}
        pageSize={PAGE_SIZE}
        onPageChange={setCurrentPage}
      />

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
