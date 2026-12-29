"use client";

import React, { useEffect } from "react";
import { X, Send } from "lucide-react";
import { RoadmapItem } from "@/lib/roadmapTypes";
import { DEFAULT_BAR_COLOR } from "../types";
import { formatShortDate } from "../timelineUtils";

interface CommentsDrawerProps {
  item: RoadmapItem;
  newCommentText: string;
  onCommentTextChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export function CommentsDrawer({
  item,
  newCommentText,
  onCommentTextChange,
  onSubmit,
  onClose,
}: CommentsDrawerProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex justify-end"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-surface-container-lowest border-l border-outline-variant h-full shadow-md flex flex-col justify-between p-5 text-on-surface"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col min-h-0 flex-1">
          <div className="flex items-start justify-between gap-2 border-b border-outline-variant pb-3 mb-4 shrink-0">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: item.color || DEFAULT_BAR_COLOR }}
                />
                <h3 className="text-base font-semibold text-on-surface truncate">{item.title}</h3>
              </div>
              <p className="text-xs text-on-surface-variant tabular-nums">
                {formatShortDate(item.startDate)} – {formatShortDate(item.endDate)}
                {item.assignee ? ` · ${item.assignee}` : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="닫기"
              className="p-1.5 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low cursor-pointer shrink-0"
            >
              <X size={16} />
            </button>
          </div>

          <div className="flex items-center justify-between text-xs font-medium text-on-surface-variant mb-2.5 shrink-0">
            <span>댓글</span>
            <span className="tabular-nums">{item.comments.length}개</span>
          </div>

          <div className="space-y-2.5 overflow-y-auto pr-1 flex-1">
            {item.comments.length === 0 ? (
              <div className="py-16 text-center text-xs text-on-surface-variant">
                아직 등록된 댓글이 없습니다.
              </div>
            ) : (
              item.comments.map((comm) => (
                <div
                  key={comm.id}
                  className="p-3 rounded-lg bg-surface-container-low border border-outline-variant space-y-1 text-sm"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-on-surface">{comm.authorName}</span>
                    <span className="text-on-surface-variant tabular-nums">{comm.createdAt}</span>
                  </div>
                  <p className="text-sm text-on-surface leading-relaxed">{comm.content}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <form onSubmit={onSubmit} className="pt-3 mt-3 border-t border-outline-variant flex gap-2 shrink-0">
          <input
            type="text"
            value={newCommentText}
            onChange={(e) => onCommentTextChange(e.target.value)}
            placeholder="댓글 입력"
            className="flex-1 px-3 py-2 rounded-md border border-outline-variant bg-surface-container-low text-sm text-on-surface focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
            required
          />
          <button
            type="submit"
            className="ui-button px-3.5 py-2 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer inline-flex items-center gap-1.5 shrink-0"
          >
            <Send size={13} />
            <span>등록</span>
          </button>
        </form>
      </div>
    </div>
  );
}
