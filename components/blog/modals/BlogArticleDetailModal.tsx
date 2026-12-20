"use client";

import React from "react";
import { X, Clock, ThumbsUp, Pencil, Trash2 } from "lucide-react";
import { MarkdownRenderer } from "@/components/common/MarkdownRenderer";
import type { BlogPostItem } from "../types";

interface BlogArticleDetailModalProps {
  article: BlogPostItem | null;
  userEmail?: string | null;
  isAdmin: boolean;
  onClose: () => void;
  onEdit: (article: BlogPostItem) => void;
  onDelete: (article: BlogPostItem) => void;
  onToggleLike: (postId: string) => void;
}

export function BlogArticleDetailModal({
  article,
  userEmail,
  isAdmin,
  onClose,
  onEdit,
  onDelete,
  onToggleLike,
}: BlogArticleDetailModalProps) {
  if (!article) return null;

  const canManage = Boolean(userEmail && (article.authorEmail === userEmail || isAdmin));

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="w-full max-w-3xl bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6 space-y-4 max-h-[90vh] flex flex-col">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-outline-variant shrink-0">
          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="ui-badge px-2 py-0.5 rounded font-bold bg-primary/10 text-primary">
                {article.category}
              </span>
              <span className="text-xs text-on-surface-variant font-mono inline-flex items-center gap-1">
                <Clock size={12} />
                <span>{article.readTime}분 분량</span>
              </span>
            </div>
            <h1 className="ui-page-title text-on-surface break-keep">{article.title}</h1>
            <div className="text-xs text-on-surface-variant flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-on-surface">{article.authorName}</span>
              <span>{new Date(article.createdAt).toLocaleDateString()}</span>
              <span>조회 {article.views}</span>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {canManage && (
              <>
                <button
                  type="button"
                  onClick={() => onEdit(article)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-xs font-medium text-on-surface cursor-pointer transition-colors"
                  title="아티클 수정"
                >
                  <Pencil size={13} />
                  <span className="hidden sm:inline">수정</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(article)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-destructive/10 text-xs font-medium text-destructive cursor-pointer transition-colors"
                  title="아티클 삭제"
                >
                  <Trash2 size={13} />
                  <span className="hidden sm:inline">삭제</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container cursor-pointer transition-colors"
              aria-label="닫기"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* 마크다운 본문 스크롤 영역 */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-on-surface leading-relaxed text-xs sm:text-sm">
          <MarkdownRenderer content={article.content} />

          {article.tags?.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-3 border-t border-outline-variant">
              {article.tags.map((t) => (
                <span
                  key={t}
                  className="px-2 py-0.5 rounded bg-surface-container text-primary font-mono text-[11px]"
                >
                  #{t}
                </span>
              ))}
            </div>
          )}

          <div className="pt-4 flex justify-center">
            <button
              type="button"
              onClick={() => onToggleLike(article._id)}
              className={`flex items-center gap-2 px-5 py-2 rounded-full border transition-all cursor-pointer text-xs font-semibold ${
                userEmail && article.likes?.includes(userEmail)
                  ? "bg-primary text-on-primary border-primary"
                  : "bg-surface-container text-on-surface border-outline-variant hover:border-primary"
              }`}
            >
              <ThumbsUp size={14} />
              <span>도움이 됐어요 {article.likes?.length || 0}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
