"use client";

import React from "react";
import {
  Calendar,
  Eye,
  Megaphone,
  MessageCircle,
  MessageSquareText,
  Pencil,
  ThumbsUp,
  Trash2,
} from "lucide-react";
import { stripMarkdown } from "@/lib/markdown";
import type { PostData } from "../types";

interface BoardPostListProps {
  posts: PostData[];
  isLoading: boolean;
  userEmail?: string | null;
  canManage: (post: PostData) => boolean;
  onOpenDetail: (post: PostData) => void;
  onOpenEdit: (post: PostData) => void;
  onDeletePost: (post: PostData) => void;
  onContextMenu: (e: React.MouseEvent, post: PostData | null) => void;
}

export function BoardPostList({
  posts,
  isLoading,
  userEmail,
  canManage,
  onOpenDetail,
  onOpenEdit,
  onDeletePost,
  onContextMenu,
}: BoardPostListProps) {
  return (
    <div onContextMenu={(e) => onContextMenu(e, null)} className="space-y-2.5">
      {isLoading ? (
        <div className="p-12 text-center bg-surface-container-lowest border border-outline-variant rounded-xl">
          <span className="ui-caption text-on-surface-variant">게시글을 불러오는 중...</span>
        </div>
      ) : posts.length === 0 ? (
        <div className="p-12 text-center bg-surface-container-lowest border border-outline-variant rounded-xl space-y-2">
          <MessageSquareText size={28} className="mx-auto text-on-surface-variant/40" />
          <p className="ui-body text-on-surface">등록된 게시글이 없습니다.</p>
          <p className="ui-caption text-on-surface-variant">첫 번째 글을 작성하여 스터디원들과 소통해보세요.</p>
        </div>
      ) : (
        posts.map((post) => {
          const hasLiked = Boolean(userEmail && post.likes?.includes(userEmail));

          return (
            <div
              key={post._id}
              onClick={() => onOpenDetail(post)}
              onContextMenu={(e) => onContextMenu(e, post)}
              className="p-4 bg-surface-container-lowest hover:bg-surface-container-low border border-outline-variant hover:border-primary/50 rounded-xl transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
            >
              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className={`ui-badge px-2 py-0.5 rounded font-bold flex items-center gap-1 shrink-0 ${
                      post.category === "공지"
                        ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30"
                        : "bg-surface-container text-primary"
                    }`}
                  >
                    {post.category === "공지" && <Megaphone size={11} />}
                    {post.category}
                  </span>
                  <h3 className="ui-card-title text-on-surface group-hover:text-primary transition-colors truncate">
                    {post.title}
                  </h3>
                  {post.linkedCalendarDate && (
                    <span className="ui-badge px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 flex items-center gap-1 shrink-0">
                      <Calendar size={10} />
                      {post.linkedCalendarDate}
                    </span>
                  )}
                </div>

                <p className="ui-caption text-on-surface-variant line-clamp-1">
                  {stripMarkdown(post.content)}
                </p>

                <div className="flex flex-wrap items-center gap-3 text-[11px] text-on-surface-variant pt-1">
                  <span className="font-semibold text-on-surface">{post.authorName}</span>
                  <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                  {Array.isArray(post.tags) && post.tags.length > 0 && (
                    <div className="flex items-center gap-1">
                      {post.tags.slice(0, 3).map((tg) => (
                        <span key={tg} className="text-primary font-mono">
                          #{tg}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 text-xs text-on-surface-variant shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-outline-variant">
                <span className="flex items-center gap-1">
                  <Eye size={13} />
                  {post.views}
                </span>
                <span className={`flex items-center gap-1 ${hasLiked ? "text-primary font-bold" : ""}`}>
                  <ThumbsUp size={13} />
                  {post.likes?.length || 0}
                </span>
                <span className="flex items-center gap-1">
                  <MessageCircle size={13} />
                  {post.comments?.length || 0}
                </span>
                {canManage(post) && (
                  <div
                    className="flex items-center gap-1 pl-2 border-l border-outline-variant"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => onOpenEdit(post)}
                      className="p-1 rounded hover:bg-surface-container text-on-surface-variant hover:text-primary cursor-pointer transition-colors"
                      title="게시글 수정"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePost(post)}
                      className="p-1 rounded hover:bg-destructive/10 text-on-surface-variant hover:text-destructive cursor-pointer transition-colors"
                      title="게시글 삭제"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
