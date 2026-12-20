"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import { MarkdownEditor } from "@/components/common/MarkdownEditor";
import { toast } from "@/lib/toast";
import type { PostData } from "../types";

interface BoardPostFormModalProps {
  isOpen: boolean;
  editingPost?: PostData | null;
  categories: string[];
  isAdmin: boolean;
  onClose: () => void;
  onSaved: (post: PostData, isEdit: boolean) => void;
}

export function BoardPostFormModal({
  isOpen,
  editingPost,
  categories,
  isAdmin,
  onClose,
  onSaved,
}: BoardPostFormModalProps) {
  const isEdit = Boolean(editingPost);
  const [category, setCategory] = useState<string>(editingPost?.category || "자유");
  const [title, setTitle] = useState(editingPost?.title || "");
  const [content, setContent] = useState(editingPost?.content || "");
  const [tags, setTags] = useState(
    Array.isArray(editingPost?.tags) ? editingPost.tags.join(", ") : ""
  );
  const [linkedCalendarDate, setLinkedCalendarDate] = useState(
    editingPost?.linkedCalendarDate || ""
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const availableCategories = categories.filter(
    (c) => c !== "전체" && (c !== "공지" || isAdmin || editingPost?.category === "공지")
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      toast.error("제목과 내용을 입력해주세요.");
      return;
    }

    const tagsArray = tags
      .split(",")
      .map((t) => t.trim().replace(/^#/, ""))
      .filter(Boolean);

    setIsSubmitting(true);
    try {
      const res = editingPost
        ? await fetch(`/api/board/${editingPost._id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "update_post",
              category,
              title: title.trim(),
              content: content.trim(),
              tags: tagsArray,
              linkedCalendarDate: linkedCalendarDate || null,
            }),
          })
        : await fetch("/api/board", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              category,
              title: title.trim(),
              content: content.trim(),
              tags: tagsArray,
              linkedCalendarDate: linkedCalendarDate || null,
            }),
          });

      const data = await res.json();
      if (res.ok && data.post) {
        toast.success(isEdit ? "게시글이 수정되었습니다." : "게시글이 등록되었습니다.");
        onSaved(data.post as PostData, isEdit);
        onClose();
      } else {
        toast.error(data.error || (isEdit ? "수정 실패" : "등록 실패"));
      }
    } catch {
      toast.error("네트워크 오류가 발생했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="w-full max-w-4xl bg-surface-container-lowest border border-outline-variant rounded-xl p-5 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-2.5 border-b border-outline-variant">
          <h3 className="ui-section-title text-on-surface">
            {isEdit ? "커뮤니티 글 수정" : "커뮤니티 글 작성"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container cursor-pointer transition-colors"
            aria-label="닫기"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block ui-caption font-semibold text-on-surface mb-1">
                카테고리 *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-md text-xs text-on-surface outline-hidden focus:border-primary font-medium"
              >
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block ui-caption font-semibold text-on-surface mb-1">
                캘린더 연계 일정 (선택)
              </label>
              <input
                type="date"
                value={linkedCalendarDate}
                onChange={(e) => setLinkedCalendarDate(e.target.value)}
                className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-md text-xs text-on-surface outline-hidden focus:border-primary"
              />
            </div>
          </div>

          <div>
            <label className="block ui-caption font-semibold text-on-surface mb-1">
              제목 *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="게시글 제목을 입력하세요"
              className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-md text-xs text-on-surface outline-hidden focus:border-primary"
              required
            />
          </div>

          <div>
            <label className="block ui-caption font-semibold text-on-surface mb-1">
              태그 (쉼표로 구분)
            </label>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="예: 정보처리기사, SQL, 실기합격"
              className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-md text-xs text-on-surface outline-hidden focus:border-primary"
            />
          </div>

          <div>
            <label className="block ui-caption font-semibold text-on-surface mb-1">
              내용 (마크다운 지원) *
            </label>
            <MarkdownEditor
              value={content}
              onChange={setContent}
              placeholder="마크다운으로 자유롭게 작성하세요. (제목, 목록, 코드 블록, 표, 링크 지원)"
              minHeightClass="min-h-[260px]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-outline-variant">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-3.5 py-1.5 rounded-md bg-surface-container text-on-surface-variant hover:bg-surface-container-high ui-button cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-1.5 rounded-md bg-primary text-on-primary font-medium ui-button hover:opacity-90 cursor-pointer disabled:opacity-60"
            >
              {isSubmitting ? "저장 중..." : isEdit ? "수정 완료" : "등록하기"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
