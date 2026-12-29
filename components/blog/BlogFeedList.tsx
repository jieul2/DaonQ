"use client";

import React, { useMemo, useState } from "react";
import { Clock, Eye, Pencil, ThumbsUp, Trash2 } from "lucide-react";
import { Pagination } from "@/components/common/Pagination";
import { stripMarkdown } from "@/lib/markdown";
import type { BlogPostItem } from "./types";

interface BlogFeedListProps {
  articles: BlogPostItem[];
  isLoading: boolean;
  canManage: (article: BlogPostItem) => boolean;
  onOpenArticle: (article: BlogPostItem) => void;
  onEditArticle: (article: BlogPostItem) => void;
  onDeleteArticle: (article: BlogPostItem) => void;
  onTagClick?: (tag: string) => void;
  onContextMenu: (e: React.MouseEvent, article: BlogPostItem | null) => void;
}

const PAGE_SIZE = 10;

function extractFirstImageUrl(markdown: string): string | null {
  const match = /!\[[^\]]*\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)/.exec(markdown || "");
  return match ? match[1] : null;
}

export function BlogFeedList({
  articles,
  isLoading,
  canManage,
  onOpenArticle,
  onEditArticle,
  onDeleteArticle,
  onTagClick,
  onContextMenu,
}: BlogFeedListProps) {
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(articles.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedArticles = useMemo(
    () => articles.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [articles, safePage]
  );

  if (isLoading) {
    return (
      <div className="divide-y divide-outline-variant">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="py-6 space-y-2.5 animate-pulse">
            <div className="h-3 w-40 rounded bg-surface-container-low" />
            <div className="h-5 w-2/3 rounded bg-surface-container-low" />
            <div className="h-3.5 w-full max-w-2xl rounded bg-surface-container-low" />
          </div>
        ))}
      </div>
    );
  }

  if (articles.length === 0) {
    return (
      <div className="py-20 px-6 rounded-lg border border-dashed border-outline-variant bg-surface-container-lowest text-center space-y-1.5">
        <p className="text-sm font-medium text-on-surface">발행된 아티클이 없습니다.</p>
        <p className="text-xs text-on-surface-variant">첫 번째 글을 작성해 보세요.</p>
      </div>
    );
  }

  return (
    <div onContextMenu={(e) => onContextMenu(e, null)} className="space-y-4">
      <div className="divide-y divide-outline-variant border-b border-outline-variant">
        {pagedArticles.map((item) => {
          const thumbUrl = extractFirstImageUrl(item.content);
          const excerptText = stripMarkdown(item.excerpt || item.content || "").slice(0, 180);

          return (
            <article
              key={item._id}
              onClick={() => onOpenArticle(item)}
              onContextMenu={(e) => {
                e.stopPropagation();
                onContextMenu(e, item);
              }}
              className="group py-6 flex items-start justify-between gap-6 cursor-pointer"
            >
              <div className="min-w-0 flex-1 space-y-2">
                {/* 메타 라인 */}
                <div className="flex items-center gap-2 text-xs text-on-surface-variant flex-wrap">
                  <span className="font-medium text-on-surface">{item.authorName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-primary font-medium">{item.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {new Date(item.createdAt).toLocaleDateString("ko-KR")}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Clock size={11} />
                    {item.readTime}분
                  </span>
                </div>

                {/* 제목 */}
                <h2 className="text-lg sm:text-xl font-semibold text-on-surface group-hover:text-primary transition-colors leading-snug break-keep">
                  {item.title}
                </h2>

                {/* 본문 요약 */}
                {excerptText && (
                  <p className="text-sm text-on-surface-variant leading-relaxed line-clamp-2 max-w-3xl">
                    {excerptText}
                  </p>
                )}

                {/* 태그 · 반응 · 관리 */}
                <div className="flex items-center justify-between gap-3 pt-1 flex-wrap">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {Array.isArray(item.tags) &&
                      item.tags.slice(0, 3).map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onTagClick?.(tag);
                          }}
                          className="px-2 py-0.5 rounded bg-surface-container-low hover:bg-surface-container text-[11px] text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
                        >
                          #{tag}
                        </button>
                      ))}
                  </div>

                  <div className="flex items-center gap-3 text-xs text-on-surface-variant tabular-nums shrink-0">
                    <span className="inline-flex items-center gap-1">
                      <Eye size={13} />
                      {item.views}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <ThumbsUp size={13} />
                      {item.likes?.length || 0}
                    </span>
                    {canManage(item) && (
                      <div
                        className="flex items-center gap-0.5 pl-2 border-l border-outline-variant opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => onEditArticle(item)}
                          className="p-1 rounded hover:bg-surface-container text-on-surface-variant hover:text-on-surface cursor-pointer"
                          title="수정"
                          aria-label="아티클 수정"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteArticle(item)}
                          className="p-1 rounded hover:bg-error/10 text-on-surface-variant hover:text-error cursor-pointer"
                          title="삭제"
                          aria-label="아티클 삭제"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {thumbUrl && (
                <div className="hidden sm:block w-36 h-24 rounded-md overflow-hidden border border-outline-variant bg-surface-container-low shrink-0 self-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={thumbUrl}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </article>
          );
        })}
      </div>

      <Pagination
        currentPage={safePage}
        totalItems={articles.length}
        pageSize={PAGE_SIZE}
        onPageChange={setCurrentPage}
      />
    </div>
  );
}
