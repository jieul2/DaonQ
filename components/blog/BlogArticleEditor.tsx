"use client";

import React, { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { MarkdownEditor } from "@/components/common/MarkdownEditor";
import { toast } from "@/lib/toast";
import type { BlogPostItem } from "./types";

interface BlogArticleEditorProps {
  editingArticle: BlogPostItem | null;
  categories: string[];
  onCancel: () => void;
  onSaved: (article: BlogPostItem, isEdit: boolean) => void;
}

export function BlogArticleEditor({
  editingArticle,
  categories,
  onCancel,
  onSaved,
}: BlogArticleEditorProps) {
  const isEdit = Boolean(editingArticle);
  const availableCategories = categories.filter((c) => c !== "전체");

  const [title, setTitle] = useState(editingArticle?.title || "");
  const [category, setCategory] = useState(
    editingArticle?.category || availableCategories[0] || "기술/개발"
  );
  const [excerpt, setExcerpt] = useState(editingArticle?.excerpt || "");
  const [content, setContent] = useState(editingArticle?.content || "");
  const [tags, setTags] = useState(
    Array.isArray(editingArticle?.tags) ? editingArticle.tags.join(", ") : ""
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      toast.error("제목과 본문을 입력하세요.");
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
        toast.success(isEdit ? "아티클을 수정했습니다." : "아티클을 발행했습니다.");
        onSaved(data.post as BlogPostItem, isEdit);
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
    <form onSubmit={handleSubmit} className="w-full pb-12 space-y-5">
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-outline-variant">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-xs font-medium text-on-surface-variant hover:text-on-surface cursor-pointer"
        >
          <ArrowLeft size={13} />
          <span>취소</span>
        </button>

        <div className="flex items-center gap-2">
          <span className="text-xs text-on-surface-variant">
            {isEdit ? "글 수정" : "새 아티클"}
          </span>
          <button
            type="submit"
            disabled={isSubmitting}
            className="ui-button px-4 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting ? "저장 중..." : isEdit ? "수정 완료" : "발행하기"}
          </button>
        </div>
      </div>

      <div className="w-full space-y-4">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="제목을 입력하세요"
          className="w-full bg-transparent text-2xl sm:text-3xl font-semibold text-on-surface placeholder:text-on-surface-variant/50 border-b border-outline-variant pb-3 focus:outline-none focus:border-primary"
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="카테고리"
            className="px-3 py-2 rounded-md border border-outline-variant bg-surface-container-lowest text-xs text-on-surface focus:outline-none focus:border-primary cursor-pointer"
          >
            {availableCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="태그 (쉼표 구분)"
            aria-label="태그"
            className="px-3 py-2 rounded-md border border-outline-variant bg-surface-container-lowest text-xs text-on-surface focus:outline-none focus:border-primary"
          />

          <input
            type="text"
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            placeholder="한 줄 요약 (선택)"
            aria-label="한 줄 요약"
            className="px-3 py-2 rounded-md border border-outline-variant bg-surface-container-lowest text-xs text-on-surface focus:outline-none focus:border-primary"
          />
        </div>

        <MarkdownEditor
          value={content}
          onChange={setContent}
          placeholder="마크다운으로 본문을 작성하세요."
          minHeightClass="min-h-[460px]"
        />
      </div>
    </form>
  );
}
