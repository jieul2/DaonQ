"use client";

import React, { useState } from "react";
import {
  X,
  Calendar,
  CalendarPlus,
  ThumbsUp,
  MessageCircle,
  Send,
  Pencil,
  Trash2,
  Check,
} from "lucide-react";
import { MarkdownRenderer } from "@/components/common/MarkdownRenderer";
import { alertModal } from "@/lib/alert";
import { toast } from "@/lib/toast";
import type { CommentData, PostData } from "../types";

interface BoardPostDetailModalProps {
  post: PostData | null;
  userEmail?: string | null;
  isAdmin: boolean;
  onClose: () => void;
  onEdit: (post: PostData) => void;
  onDelete: (post: PostData) => void;
  onToggleLike: (postId: string) => void;
  onAddToCalendar: (dateStr: string, title: string) => void;
  onCommentsUpdated: (postId: string, comments: CommentData[]) => void;
}

export function BoardPostDetailModal({
  post,
  userEmail,
  isAdmin,
  onClose,
  onEdit,
  onDelete,
  onToggleLike,
  onAddToCalendar,
  onCommentsUpdated,
}: BoardPostDetailModalProps) {
  const [commentInput, setCommentInput] = useState("");
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentText, setEditingCommentText] = useState("");

  if (!post) return null;

  const canManagePost = Boolean(userEmail && (post.authorEmail === userEmail || isAdmin));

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
        toast.success("댓글이 등록되었습니다.");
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
      toast.error("댓글 내용을 입력해주세요.");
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
        toast.success("댓글이 수정되었습니다.");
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
        toast.success("댓글이 삭제되었습니다.");
      } else {
        toast.error(data.error || "댓글 삭제 실패");
      }
    } catch {
      toast.error("댓글 삭제 실패");
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="w-full max-w-3xl bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6 space-y-4 max-h-[90vh] flex flex-col">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-outline-variant shrink-0">
          <div className="space-y-1 min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="ui-badge px-2 py-0.5 rounded bg-primary/10 text-primary font-bold">
                {post.category}
              </span>
              <span className="text-xs text-on-surface-variant">
                {new Date(post.createdAt).toLocaleString()}
              </span>
            </div>
            <h2 className="ui-section-title text-on-surface break-keep">{post.title}</h2>
            <div className="text-xs text-on-surface-variant flex items-center gap-2">
              <span className="font-semibold text-on-surface">{post.authorName}</span>
              <span>조회 {post.views}</span>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {canManagePost && (
              <>
                <button
                  type="button"
                  onClick={() => onEdit(post)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-xs font-medium text-on-surface cursor-pointer transition-colors"
                  title="게시글 수정"
                >
                  <Pencil size={13} />
                  <span className="hidden sm:inline">수정</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(post)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-destructive/10 text-xs font-medium text-destructive cursor-pointer transition-colors"
                  title="게시글 삭제"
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

        {/* 본문 스크롤 영역 */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1">
          {post.linkedCalendarDate && (
            <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300 font-medium">
                <Calendar size={14} />
                <span>연계 일정: {post.linkedCalendarDate}</span>
              </div>
              <button
                type="button"
                onClick={() => onAddToCalendar(post.linkedCalendarDate!, post.title)}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500 text-white font-bold text-xs hover:bg-amber-600 cursor-pointer shrink-0"
              >
                <CalendarPlus size={12} />
                <span>내 캘린더에 추가</span>
              </button>
            </div>
          )}

          {/* 마크다운 본문 */}
          <MarkdownRenderer content={post.content} className="text-xs sm:text-sm leading-relaxed" />

          {post.tags?.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-2">
              {post.tags.map((t) => (
                <span
                  key={t}
                  className="px-2 py-0.5 rounded bg-surface-container text-primary font-mono text-[11px]"
                >
                  #{t}
                </span>
              ))}
            </div>
          )}

          {/* 좋아요 버튼 */}
          <div className="pt-2 flex justify-center">
            <button
              type="button"
              onClick={() => onToggleLike(post._id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full border transition-all cursor-pointer text-xs font-semibold ${
                userEmail && post.likes?.includes(userEmail)
                  ? "bg-primary text-on-primary border-primary"
                  : "bg-surface-container text-on-surface border-outline-variant hover:border-primary"
              }`}
            >
              <ThumbsUp size={14} />
              <span>좋아요 {post.likes?.length || 0}</span>
            </button>
          </div>

          {/* 댓글 섹션 (마크다운 지원) */}
          <div className="pt-4 border-t border-outline-variant space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="ui-card-title text-on-surface flex items-center gap-1.5">
                <MessageCircle size={14} />
                <span>댓글 ({post.comments?.length || 0})</span>
              </h4>
              <span className="ui-caption text-on-surface-variant">마크다운 지원</span>
            </div>

            <div className="space-y-2">
              {post.comments?.map((c) => {
                const canEditComment = Boolean(userEmail && (c.authorEmail === userEmail || isAdmin));
                const canDeleteComment = Boolean(
                  userEmail && (c.authorEmail === userEmail || post.authorEmail === userEmail || isAdmin)
                );
                const isEditingThis = editingCommentId === c.id;

                return (
                  <div key={c.id} className="p-3 rounded-lg bg-surface-container-low text-xs space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-on-surface-variant">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-on-surface">{c.authorName}</span>
                        <span>
                          {new Date(c.createdAt).toLocaleString([], {
                            month: "2-digit",
                            day: "2-digit",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      {(canEditComment || canDeleteComment) && !isEditingThis && (
                        <div className="flex items-center gap-1">
                          {canEditComment && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCommentId(c.id);
                                setEditingCommentText(c.content);
                              }}
                              className="p-1 rounded text-on-surface-variant hover:text-primary hover:bg-surface-container cursor-pointer transition-colors"
                              title="댓글 수정"
                            >
                              <Pencil size={12} />
                            </button>
                          )}
                          {canDeleteComment && (
                            <button
                              type="button"
                              onClick={() => handleDeleteComment(c.id)}
                              className="p-1 rounded text-on-surface-variant hover:text-destructive hover:bg-destructive/10 cursor-pointer transition-colors"
                              title="댓글 삭제"
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {isEditingThis ? (
                      <div className="space-y-1.5">
                        <textarea
                          value={editingCommentText}
                          onChange={(e) => setEditingCommentText(e.target.value)}
                          rows={3}
                          className="w-full px-2.5 py-2 bg-surface-container-lowest border border-primary rounded-md text-xs text-on-surface font-mono outline-hidden resize-y"
                        />
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCommentId(null);
                              setEditingCommentText("");
                            }}
                            className="px-2.5 py-1 rounded bg-surface-container text-on-surface-variant hover:bg-surface-container-high text-[11px] font-medium cursor-pointer"
                          >
                            취소
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveCommentEdit(c.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-primary text-on-primary text-[11px] font-medium hover:opacity-90 cursor-pointer"
                          >
                            <Check size={12} />
                            <span>저장</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <MarkdownRenderer content={c.content} className="text-xs leading-relaxed" />
                    )}
                  </div>
                );
              })}
            </div>

            {/* 댓글 작성 폼 (Ctrl+Enter 등록, Shift+Enter/Enter 줄바꿈) */}
            <form onSubmit={handleAddComment} className="flex items-end gap-2 pt-1">
              <textarea
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                    e.preventDefault();
                    handleAddComment(e);
                  }
                }}
                rows={2}
                placeholder="댓글을 입력하세요. 마크다운(`코드`, **굵게** 등) 지원, Ctrl+Enter로 등록"
                className="flex-1 px-3 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-xs text-on-surface outline-hidden focus:border-primary resize-y"
              />
              <button
                type="submit"
                disabled={isSubmittingComment || !commentInput.trim()}
                className="p-2.5 bg-primary text-on-primary rounded-lg hover:opacity-90 cursor-pointer disabled:opacity-50 shrink-0"
                title="댓글 등록 (Ctrl+Enter)"
              >
                <Send size={14} />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
