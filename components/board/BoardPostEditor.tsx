"use client";

import React, { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { MarkdownEditor } from "@/components/common/MarkdownEditor";
import { toast } from "@/lib/toast";
import type { PostData } from "./types";

interface BoardPostEditorProps {
  editingPost: PostData | null;
  categories: string[];
  isAdmin: boolean;
  onCancel: () => void;
  onSaved: (post: PostData, isEdit: boolean) => void;
}

export function BoardPostEditor({
  editingPost,
  categories,
  isAdmin,
  onCancel,
  onSaved,
}: BoardPostEditorProps) {
  const isEdit = Boolean(editingPost);
  const availableCategories = categories.filter(
    (c) => c !== "전체" && (c !== "공지" || isAdmin || editingPost?.category === "공지")
  );

  const [category, setCategory] = useState<string>(
    editingPost?.category || availableCategories[0] || "자유"
  );
  const [title, setTitle] = useState(editingPost?.title || "");
  const [content, setContent] = useState(editingPost?.content || "");
  const [tags, setTags] = useState(
    Array.isArray(editingPost?.tags) ? editingPost.tags.join(", ") : ""
  );
  const [linkedCalendarDate, setLinkedCalendarDate] = useState(
    editingPost?.linkedCalendarDate || ""
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      toast.error("제목과 내용을 입력하세요.");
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
        toast.success(isEdit ? "게시글을 수정했습니다." : "게시글을 등록했습니다.");
        onSaved(data.post as PostData, isEdit);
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
            {isEdit ? "게시글 수정" : "새 게시글"}
          </span>
          <button
            type="submit"
            disabled={isSubmitting}
            className="ui-button px-4 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting ? "저장 중..." : isEdit ? "수정 완료" : "등록하기"}
          </button>
        </div>
      </div>

      <div className="w-full space-y-4">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="제목을 입력하세요"
          className="w-full bg-transparent text-xl sm:text-2xl font-semibold text-on-surface placeholder:text-on-surface-variant/50 border-b border-outline-variant pb-3 focus:outline-none focus:border-primary"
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
            type="date"
            value={linkedCalendarDate}
            onChange={(e) => setLinkedCalendarDate(e.target.value)}
            aria-label="연계 일정"
            className="px-3 py-2 rounded-md border border-outline-variant bg-surface-container-lowest text-xs text-on-surface tabular-nums focus:outline-none focus:border-primary"
          />
        </div>

        <MarkdownEditor
          value={content}
          onChange={setContent}
          placeholder="마크다운으로 내용을 작성하세요."
          minHeightClass="min-h-[420px]"
        />
      </div>
    </form>
  );
}
