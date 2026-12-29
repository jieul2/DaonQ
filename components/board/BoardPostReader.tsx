"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  Calendar,
  CalendarPlus,
  Check,
  Eye,
  MessageCircle,
  Pencil,
  Send,
  ThumbsUp,
  Trash2,
} from "lucide-react";
import { MarkdownRenderer } from "@/components/common/MarkdownRenderer";
import { alertModal } from "@/lib/alert";
import { toast } from "@/lib/toast";
import type { CommentData, PostData } from "./types";

interface BoardPostReaderProps {
  post: PostData;
  userEmail?: string | null;
  isAdmin: boolean;
  canManage: boolean;
  onBack: () => void;
  onEdit: (post: PostData) => void;
  onDelete: (post: PostData) => void;
  onToggleLike: (postId: string) => void;
  onAddToCalendar: (dateStr: string, title: string) => void;
  onCommentsUpdated: (postId: string, comments: CommentData[]) => void;
}

export function BoardPostReader({
  post,
  userEmail,
  isAdmin,
  canManage,
  onBack,
  onEdit,
  onDelete,
  onToggleLike,
  onAddToCalendar,
  onCommentsUpdated,
}: BoardPostReaderProps) {
  const [commentInput, setCommentInput] = useState("");
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentText, setEditingCommentText] = useState("");

  const liked = Boolean(userEmail && post.likes?.includes(userEmail));

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentInput.trim() || isSubmittingComment) return;

    setIsSubmittingComment(true);
    try {
      const res = await fetch(`/api/board/${post._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "add_comment", commentText: commentInput.trim() }),
      });

      const data = await res.json();
      if (res.ok && Array.isArray(data.comments)) {
        onCommentsUpdated(post._id, data.comments);
        setCommentInput("");
        toast.success("댓글을 등록했습니다.");
      } else {
        toast.error(data.error || "댓글 등록 실패");
      }
    } catch {
      toast.error("댓글 등록 실패");
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const handleSaveCommentEdit = async (commentId: string) => {
    if (!editingCommentText.trim()) {
      toast.error("댓글 내용을 입력하세요.");
      return;
    }

    try {
      const res = await fetch(`/api/board/${post._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "edit_comment",
          commentId,
          commentText: editingCommentText.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.comments)) {
        onCommentsUpdated(post._id, data.comments);
        setEditingCommentId(null);
        setEditingCommentText("");
        toast.success("댓글을 수정했습니다.");
      } else {
        toast.error(data.error || "댓글 수정 실패");
      }
    } catch {
      toast.error("댓글 수정 실패");
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    const ok = await alertModal.confirm({
      title: "댓글 삭제",
      message: "이 댓글을 삭제하시겠습니까?",
      confirmText: "삭제",
      cancelText: "취소",
      isDestructive: true,
    });
    if (!ok) return;

    try {
      const res = await fetch(`/api/board/${post._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete_comment", commentId }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.comments)) {
        onCommentsUpdated(post._id, data.comments);
        toast.success("댓글을 삭제했습니다.");
      } else {
        toast.error(data.error || "댓글 삭제 실패");
      }
    } catch {
      toast.error("댓글 삭제 실패");
    }
  };

  return (
    <div className="w-full pb-16 space-y-6">
      {/* 상단 액션 바 */}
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
              onClick={() => onEdit(post)}
              className="ui-button inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface cursor-pointer"
            >
              <Pencil size={13} />
              <span>수정</span>
            </button>
            <button
              type="button"
              onClick={() => onDelete(post)}
              className="ui-button inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-error/10 text-error cursor-pointer"
            >
              <Trash2 size={13} />
              <span>삭제</span>
            </button>
          </div>
        )}
      </div>

      {/* 본문 스레드 */}
      <article className="w-full space-y-6">
        <header className="space-y-2.5 pb-4 border-b border-outline-variant">
          <div className="flex items-center gap-2 text-xs">
            <span className="px-2 py-0.5 rounded bg-primary/10 text-primary font-medium">
              {post.category}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-semibold text-on-surface leading-snug break-keep">
            {post.title}
          </h1>
          <div className="flex items-center gap-2.5 text-xs text-on-surface-variant flex-wrap">
            <span className="font-medium text-on-surface">{post.authorName}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {new Date(post.createdAt).toLocaleString("ko-KR", {
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Eye size={12} />
              {post.views}
            </span>
          </div>
        </header>

        {post.linkedCalendarDate && (
          <div className="p-3 rounded-lg bg-surface-container-low border border-outline-variant flex items-center justify-between gap-2 flex-wrap">
            <span className="inline-flex items-center gap-2 text-xs font-medium text-on-surface tabular-nums">
              <Calendar size={14} className="text-primary" />
              연계 일정: {post.linkedCalendarDate}
            </span>
            <button
              type="button"
              onClick={() => onAddToCalendar(post.linkedCalendarDate!, post.title)}
              className="ui-button inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer shrink-0"
            >
              <CalendarPlus size={12} />
              <span>내 캘린더에 추가</span>
            </button>
          </div>
        )}

        <div className="py-1 text-sm sm:text-[15px] leading-7 text-on-surface">
          <MarkdownRenderer content={post.content} />
        </div>

        {Array.isArray(post.tags) && post.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-2">
            {post.tags.map((t) => (
              <span
                key={t}
                className="px-2 py-0.5 rounded bg-surface-container-low text-on-surface-variant text-xs"
              >
                #{t}
              </span>
            ))}
          </div>
        )}

        <div className="py-3 flex justify-center">
          <button
            type="button"
            onClick={() => onToggleLike(post._id)}
            className={`inline-flex items-center gap-2 px-5 py-2 rounded-full border text-xs font-medium cursor-pointer transition-colors ${
              liked
                ? "bg-primary text-on-primary border-primary"
                : "bg-surface-container-lowest text-on-surface border-outline-variant hover:border-primary"
            }`}
          >
            <ThumbsUp size={14} />
            <span className="tabular-nums">추천 {post.likes?.length || 0}</span>
          </button>
        </div>

        {/* 댓글 스레드 */}
        <section className="pt-5 border-t border-outline-variant space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-on-surface inline-flex items-center gap-1.5">
              <MessageCircle size={14} />
              <span>댓글</span>
              <span className="text-primary tabular-nums">{post.comments?.length || 0}</span>
            </h2>
            <span className="text-[11px] text-on-surface-variant">마크다운 지원 · Ctrl+Enter 등록</span>
          </div>

          {post.comments && post.comments.length > 0 ? (
            <ul className="divide-y divide-outline-variant border-t border-b border-outline-variant">
              {post.comments.map((c) => {
                const canEditComment = Boolean(userEmail && (c.authorEmail === userEmail || isAdmin));
                const canDeleteComment = Boolean(
                  userEmail &&
                    (c.authorEmail === userEmail || post.authorEmail === userEmail || isAdmin)
                );
                const isEditingThis = editingCommentId === c.id;

                return (
                  <li key={c.id} className="py-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-on-surface-variant">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-on-surface">{c.authorName}</span>
                        <span className="tabular-nums">
                          {new Date(c.createdAt).toLocaleString("ko-KR", {
                            month: "2-digit",
                            day: "2-digit",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      {(canEditComment || canDeleteComment) && !isEditingThis && (
                        <div className="flex items-center gap-0.5">
                          {canEditComment && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCommentId(c.id);
                                setEditingCommentText(c.content);
                              }}
                              className="p-1 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low cursor-pointer"
                              title="댓글 수정"
                              aria-label="댓글 수정"
                            >
                              <Pencil size={12} />
                            </button>
                          )}
                          {canDeleteComment && (
                            <button
                              type="button"
                              onClick={() => handleDeleteComment(c.id)}
                              className="p-1 rounded text-on-surface-variant hover:text-error hover:bg-error/10 cursor-pointer"
                              title="댓글 삭제"
                              aria-label="댓글 삭제"
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {isEditingThis ? (
                      <div className="space-y-2">
                        <textarea
                          value={editingCommentText}
                          onChange={(e) => setEditingCommentText(e.target.value)}
                          rows={3}
                          className="w-full px-3 py-2 bg-surface-container-lowest border border-primary rounded-md text-xs text-on-surface focus:outline-none resize-y"
                        />
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCommentId(null);
                              setEditingCommentText("");
                            }}
                            className="px-2.5 py-1 rounded border border-outline-variant text-xs text-on-surface-variant hover:text-on-surface cursor-pointer"
                          >
                            취소
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveCommentEdit(c.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-primary text-on-primary text-xs cursor-pointer"
                          >
                            <Check size={12} />
                            <span>저장</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <MarkdownRenderer content={c.content} className="text-sm leading-relaxed" />
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="py-6 text-center text-xs text-on-surface-variant">
              아직 댓글이 없습니다.
            </p>
          )}

          <form onSubmit={handleAddComment} className="flex items-end gap-2">
            <textarea
              value={commentInput}
              onChange={(e) => setCommentInput(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                  e.preventDefault();
                  void handleAddComment(e);
                }
              }}
              rows={2}
              placeholder="댓글을 입력하세요"
              className="flex-1 px-3 py-2 bg-surface-container-lowest border border-outline-variant rounded-md text-sm text-on-surface focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30 resize-y"
            />
            <button
              type="submit"
              disabled={isSubmittingComment || !commentInput.trim()}
              className="ui-button inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-on-primary rounded-md hover:opacity-90 disabled:opacity-50 cursor-pointer shrink-0"
            >
              <Send size={13} />
              <span>등록</span>
            </button>
          </form>
        </section>
      </article>
    </div>
  );
}
