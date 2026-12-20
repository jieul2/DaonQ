"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import { MarkdownEditor } from "@/components/common/MarkdownEditor";
import { toast } from "@/lib/toast";
import type { BlogPostItem } from "../types";

interface BlogArticleFormModalProps {
  isOpen: boolean;
  editingArticle?: BlogPostItem | null;
  categories: string[];
  onClose: () => void;
  onSaved: (article: BlogPostItem, isEdit: boolean) => void;
}

export function BlogArticleFormModal({
  isOpen,
  editingArticle,
  categories,
  onClose,
  onSaved,
}: BlogArticleFormModalProps) {
  const isEdit = Boolean(editingArticle);
  const [title, setTitle] = useState(editingArticle?.title || "");
  const [category, setCategory] = useState(editingArticle?.category || "기술/개발");
  const [excerpt, setExcerpt] = useState(editingArticle?.excerpt || "");
  const [content, setContent] = useState(editingArticle?.content || "");
  const [tags, setTags] = useState(
    Array.isArray(editingArticle?.tags) ? editingArticle.tags.join(", ") : ""
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const availableCategories = categories.filter((c) => c !== "전체");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      toast.error("제목과 본문을 작성해주세요.");
      return;
    }

    const tagsArray = tags
      .split(",")
      .map((t) => t.trim().replace(/^#/, ""))
      .filter(Boolean);

    setIsSubmitting(true);
    try {
      const res = editingArticle
        ? await fetch(`/api/blog/${editingArticle._id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "update_post",
              title: title.trim(),
              category,
              excerpt: excerpt.trim(),
              content: content.trim(),
              tags: tagsArray,
            }),
          })
        : await fetch("/api/blog", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: title.trim(),
              category,
              excerpt: excerpt.trim(),
              content: content.trim(),
              tags: tagsArray,
            }),
          });

      const data = await res.json();
      if (res.ok && data.post) {
        toast.success(isEdit ? "아티클이 수정되었습니다." : "블로그 아티클이 발행되었습니다.");
        onSaved(data.post as BlogPostItem, isEdit);
        onClose();
      } else {
        toast.error(data.error || (isEdit ? "수정 실패" : "발행 실패"));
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
            {isEdit ? "블로그 아티클 수정" : "블로그 아티클 발행"}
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
                태그 (쉼표로 구분)
              </label>
              <input
                type="text"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="예: CS지식, 정처기, 코딩테스트"
                className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-md text-xs text-on-surface outline-hidden focus:border-primary"
              />
            </div>
          </div>

          <div>
            <label className="block ui-caption font-semibold text-on-surface mb-1">
              아티클 제목 *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="지식을 전달할 수 있는 제목을 입력하세요"
              className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-md text-xs text-on-surface outline-hidden focus:border-primary"
              required
            />
          </div>

          <div>
            <label className="block ui-caption font-semibold text-on-surface mb-1">
              한 줄 요약 (Excerpt)
            </label>
            <input
              type="text"
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="목록 카드에 노출될 1~2줄 요약 설명"
              className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-md text-xs text-on-surface outline-hidden focus:border-primary"
            />
          </div>

          <div>
            <label className="block ui-caption font-semibold text-on-surface mb-1">
              본문 (마크다운 지원) *
            </label>
            <MarkdownEditor
              value={content}
              onChange={setContent}
              placeholder="# 대제목&#10;## 소제목&#10;학습한 내용, 코드 블록, 정리 사항을 자유롭게 작성하세요."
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
              {isSubmitting ? "저장 중..." : isEdit ? "수정 완료" : "아티클 발행"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
