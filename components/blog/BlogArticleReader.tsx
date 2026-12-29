"use client";

import React from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Clock, Eye, Pencil, ThumbsUp, Trash2 } from "lucide-react";
import { MarkdownRenderer } from "@/components/common/MarkdownRenderer";
import type { BlogPostItem } from "./types";

interface BlogArticleReaderProps {
  article: BlogPostItem;
  userEmail?: string | null;
  canManage: boolean;
  prevArticle: BlogPostItem | null;
  nextArticle: BlogPostItem | null;
  onBack: () => void;
  onSelectArticle: (article: BlogPostItem) => void;
  onEdit: (article: BlogPostItem) => void;
  onDelete: (article: BlogPostItem) => void;
  onToggleLike: (postId: string) => void;
}

export function BlogArticleReader({
  article,
  userEmail,
  canManage,
  prevArticle,
  nextArticle,
  onBack,
  onSelectArticle,
  onEdit,
  onDelete,
  onToggleLike,
}: BlogArticleReaderProps) {
  const liked = Boolean(userEmail && article.likes?.includes(userEmail));

  return (
    <div className="w-full pb-16 space-y-6">
      {/* 상단 바 */}
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-outline-variant">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-xs font-medium text-on-surface-variant hover:text-on-surface cursor-pointer transition-colors"
        >
          <ArrowLeft size={13} />
          <span>목록으로</span>
        </button>

        {canManage && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onEdit(article)}
              className="ui-button inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface cursor-pointer"
            >
              <Pencil size={13} />
              <span>수정</span>
            </button>
            <button
              type="button"
              onClick={() => onDelete(article)}
              className="ui-button inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-error/10 text-error cursor-pointer"
            >
              <Trash2 size={13} />
              <span>삭제</span>
            </button>
          </div>
        )}
      </div>

      {/* 본문 (전체 워크스페이스 폭) */}
      <article className="w-full space-y-6">
        <header className="space-y-3 pb-5 border-b border-outline-variant">
          <span className="inline-block text-xs font-semibold text-primary">
            {article.category}
          </span>
          <h1 className="text-2xl sm:text-3xl font-semibold text-on-surface leading-tight break-keep">
            {article.title}
          </h1>
          {article.excerpt && (
            <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed">
              {article.excerpt}
            </p>
          )}
          <div className="flex items-center gap-3 text-xs text-on-surface-variant pt-1 flex-wrap">
            <span className="font-medium text-on-surface">{article.authorName}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {new Date(article.createdAt).toLocaleDateString("ko-KR", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Clock size={12} />
              {article.readTime}분
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Eye size={12} />
              {article.views}
            </span>
          </div>
        </header>

        <div className="py-2 text-on-surface leading-8 text-[15px]">
          <MarkdownRenderer content={article.content} />
        </div>

        {/* 태그 */}
        {Array.isArray(article.tags) && article.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-4 border-t border-outline-variant">
            {article.tags.map((t) => (
              <span
                key={t}
                className="px-2.5 py-1 rounded bg-surface-container-low text-on-surface-variant text-xs"
              >
                #{t}
              </span>
            ))}
          </div>
        )}

        {/* 반응 버튼 */}
        <div className="py-4 flex justify-center">
          <button
            type="button"
            onClick={() => onToggleLike(article._id)}
            className={`inline-flex items-center gap-2 px-5 py-2 rounded-full border text-xs font-medium cursor-pointer transition-colors ${
              liked
                ? "bg-primary text-on-primary border-primary"
                : "bg-surface-container-lowest text-on-surface border-outline-variant hover:border-primary"
            }`}
          >
            <ThumbsUp size={14} />
            <span className="tabular-nums">도움이 됐어요 {article.likes?.length || 0}</span>
          </button>
        </div>

        {/* 이전 / 다음 글 */}
        {(prevArticle || nextArticle) && (
          <nav className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-outline-variant">
            {prevArticle ? (
              <button
                type="button"
                onClick={() => onSelectArticle(prevArticle)}
                className="text-left p-3.5 rounded-lg border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low transition-colors cursor-pointer space-y-1"
              >
                <span className="inline-flex items-center gap-1 text-[11px] text-on-surface-variant">
                  <ChevronLeft size={12} />
                  이전 글
                </span>
                <p className="text-sm font-medium text-on-surface truncate">{prevArticle.title}</p>
              </button>
            ) : (
              <div />
            )}

            {nextArticle && (
              <button
                type="button"
                onClick={() => onSelectArticle(nextArticle)}
                className="text-right p-3.5 rounded-lg border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low transition-colors cursor-pointer space-y-1"
              >
                <span className="inline-flex items-center justify-end gap-1 text-[11px] text-on-surface-variant">
                  다음 글
                  <ChevronRight size={12} />
                </span>
                <p className="text-sm font-medium text-on-surface truncate">{nextArticle.title}</p>
              </button>
            )}
          </nav>
        )}
      </article>
    </div>
  );
}
