"use client";

import React from "react";
import { X, Send } from "lucide-react";
import { RoadmapItem } from "@/lib/roadmapTypes";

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
  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-end animate-fade-in">
      <div className="w-full max-w-md bg-surface-container-lowest border-l border-outline-variant h-full shadow-md flex flex-col justify-between p-5 sm:p-6 text-on-surface animate-slide-left">
        {/* 드로어 상단 헤더 */}
        <div>
          <div className="flex justify-between items-start border-b border-outline-variant pb-3 mb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: item.color || "#0284c7" }}
                />
                <h3 className="text-base font-bold text-on-surface">{item.title}</h3>
              </div>
              <p className="text-sm text-on-surface-variant font-mono">
                기간: {item.startDate} ~ {item.endDate}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-on-surface-variant hover:text-on-surface rounded-lg hover:bg-surface-container cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          {/* 댓글 목록 */}
          <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1 scrollbar-thin">
            <div className="flex items-center justify-between text-sm font-bold text-on-surface-variant mb-2">
              <span>참여자 댓글 및 피드백</span>
              <span className="font-mono">총 {item.comments.length}개</span>
            </div>

            {item.comments.length === 0 ? (
              <div className="py-16 text-center text-on-surface-variant text-sm">
                아직 등록된 댓글이 없습니다.
                <br />
                첫 번째 의견을 남겨보세요!
              </div>
            ) : (
              item.comments.map((comm) => (
                <div
                  key={comm.id}
                  className="p-3 bg-surface-container-low border border-outline-variant rounded-xl space-y-1 text-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-on-surface">{comm.authorName}</span>
                    <span className="text-xs text-on-surface-variant font-mono">
                      {comm.createdAt}
                    </span>
                  </div>
                  <p className="text-on-surface leading-relaxed text-sm">{comm.content}</p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* 댓글 작성 폼 */}
        <form onSubmit={onSubmit} className="pt-3 border-t border-outline-variant flex gap-2">
          <input
            type="text"
            value={newCommentText}
            onChange={(e) => onCommentTextChange(e.target.value)}
            placeholder="댓글과 피드백을 입력하세요..."
            className="flex-1 px-3.5 py-2.5 bg-surface-container-low border border-outline-variant rounded-xl text-sm text-on-surface focus:outline-none focus:border-primary font-medium"
            required
          />
          <button
            type="submit"
            className="px-4 py-2.5 bg-primary hover:opacity-90 text-on-primary font-bold text-sm rounded-xl shadow-xs transition-colors shrink-0 cursor-pointer flex items-center gap-1.5"
          >
            <Send size={14} />
            <span>등록</span>
          </button>
        </form>
      </div>
    </div>
  );
}
