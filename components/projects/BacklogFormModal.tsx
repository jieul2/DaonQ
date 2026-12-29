"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";
import type { BacklogItem } from "@/lib/roadmapTypes";

interface BacklogFormModalProps {
  isOpen: boolean;
  isEditing: boolean;
  title: string;
  setTitle: (v: string) => void;
  description: string;
  setDescription: (v: string) => void;
  status: BacklogItem["status"];
  setStatus: (v: BacklogItem["status"]) => void;
  priority: BacklogItem["priority"];
  setPriority: (v: BacklogItem["priority"]) => void;
  tagsStr: string;
  setTagsStr: (v: string) => void;
  assignee: string;
  setAssignee: (v: string) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function BacklogFormModal({
  isOpen,
  isEditing,
  title,
  setTitle,
  description,
  setDescription,
  status,
  setStatus,
  priority,
  setPriority,
  tagsStr,
  setTagsStr,
  assignee,
  setAssignee,
  onClose,
  onSubmit,
}: BacklogFormModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-outline-variant bg-surface-container-lowest p-5 shadow-md space-y-4 text-on-surface"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-outline-variant pb-3">
          <h3 className="text-base font-semibold text-on-surface">
            {isEditing ? "백로그 수정" : "새 백로그"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-3.5 text-sm">
          <div>
            <label
              htmlFor="backlog-title"
              className="block text-xs font-medium text-on-surface-variant mb-1"
            >
              제목
            </label>
            <input
              id="backlog-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="예: 오답노트 PDF 내보내기"
              className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-md text-sm text-on-surface focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
              required
              autoFocus
            />
          </div>

          <div>
            <label
              htmlFor="backlog-desc"
              className="block text-xs font-medium text-on-surface-variant mb-1"
            >
              설명 (선택)
            </label>
            <textarea
              id="backlog-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="요구사항이나 메모"
              rows={4}
              className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-md text-sm text-on-surface focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30 resize-y leading-relaxed"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="backlog-status"
                className="block text-xs font-medium text-on-surface-variant mb-1"
              >
                상태
              </label>
              <select
                id="backlog-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as BacklogItem["status"])}
                className="w-full px-2.5 py-2 bg-surface-container-low border border-outline-variant rounded-md text-sm text-on-surface focus:outline-none focus:border-primary cursor-pointer"
              >
                <option value="idea">아이디어</option>
                <option value="review">검토 중</option>
                <option value="approved">진행 확정</option>
                <option value="promoted">로드맵</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="backlog-priority"
                className="block text-xs font-medium text-on-surface-variant mb-1"
              >
                우선순위
              </label>
              <select
                id="backlog-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as BacklogItem["priority"])}
                className="w-full px-2.5 py-2 bg-surface-container-low border border-outline-variant rounded-md text-sm text-on-surface focus:outline-none focus:border-primary cursor-pointer"
              >
                <option value="urgent">긴급</option>
                <option value="high">높음</option>
                <option value="medium">보통</option>
                <option value="low">낮음</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="backlog-tags"
                className="block text-xs font-medium text-on-surface-variant mb-1"
              >
                태그 (쉼표 구분)
              </label>
              <input
                id="backlog-tags"
                type="text"
                value={tagsStr}
                onChange={(e) => setTagsStr(e.target.value)}
                placeholder="UI, 기출"
                className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-md text-sm text-on-surface focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
              />
            </div>

            <div>
              <label
                htmlFor="backlog-assignee"
                className="block text-xs font-medium text-on-surface-variant mb-1"
              >
                담당자 (선택)
              </label>
              <input
                id="backlog-assignee"
                type="text"
                value={assignee}
                onChange={(e) => setAssignee(e.target.value)}
                placeholder="이름"
                className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-md text-sm text-on-surface focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-outline-variant">
            <button
              type="button"
              onClick={onClose}
              className="ui-button px-3.5 py-2 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              className="ui-button px-4 py-2 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer"
            >
              {isEditing ? "저장" : "등록"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
