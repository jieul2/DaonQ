"use client";

import React from "react";
import { X, Clock, CheckCircle2, Circle, Edit3, Trash2 } from "lucide-react";
import { MarkdownRenderer } from "@/components/common/MarkdownRenderer";
import type { TaskItem } from "./types";

interface TaskDetailModalProps {
  task: TaskItem | null;
  categoryName: string;
  onClose: () => void;
  onToggleTask: (taskId: string) => void;
  onEditTask: (task: TaskItem) => void;
  onDeleteTask: (taskId: string) => void;
}

export function TaskDetailModal({
  task,
  categoryName,
  onClose,
  onToggleTask,
  onEditTask,
  onDeleteTask,
}: TaskDetailModalProps) {
  if (!task) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
    >
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 w-full max-w-lg max-h-[85vh] flex flex-col space-y-4 text-on-surface">
        {/* 헤더 */}
        <div className="flex items-start justify-between gap-3 border-b border-outline-variant pb-3 shrink-0">
          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="ui-badge px-2 py-0.5 rounded bg-surface-container text-primary font-semibold">
                {categoryName}
              </span>
              <span className="ui-badge px-2 py-0.5 rounded bg-surface-container-low border border-outline-variant text-on-surface-variant font-medium">
                {task.completed ? "완료됨" : "진행중"}
              </span>
              <span className="ui-caption inline-flex items-center gap-1 font-mono text-on-surface-variant">
                <Clock size={12} />
                <span>{task.dueDate ? task.dueDate : "기한 없음"}</span>
              </span>
            </div>
            <h2
              className={`ui-section-title text-on-surface break-words ${
                task.completed ? "line-through text-on-surface-variant" : ""
              }`}
            >
              {task.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container cursor-pointer shrink-0"
            aria-label="닫기"
          >
            <X size={16} />
          </button>
        </div>

        {/* 메모 본문 (마크다운 지원, 넓은 스크롤 영역) */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-2 min-h-[120px]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-on-surface-variant">메모</span>
            <span className="text-[11px] text-on-surface-variant">마크다운 지원</span>
          </div>
          {task.memo && task.memo.trim() ? (
            <div className="p-3.5 rounded-lg bg-surface-container-low border border-outline-variant">
              <MarkdownRenderer content={task.memo} className="text-xs sm:text-sm leading-relaxed" />
            </div>
          ) : (
            <div className="p-6 text-center rounded-lg bg-surface-container-low border border-dashed border-outline-variant ui-caption text-on-surface-variant">
              등록된 메모가 없습니다.
            </div>
          )}
        </div>

        {/* 액션 바 */}
        <div className="flex items-center justify-between gap-2 pt-3 border-t border-outline-variant shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => onToggleTask(task.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-xs font-medium text-on-surface cursor-pointer transition-colors"
          >
            {task.completed ? (
              <>
                <Circle size={13} className="text-on-surface-variant" />
                <span>미완료로 복원</span>
              </>
            ) : (
              <>
                <CheckCircle2 size={13} className="text-emerald-500" />
                <span>완료 처리</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onDeleteTask(task.id);
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-destructive/10 text-xs font-medium text-destructive cursor-pointer transition-colors"
            >
              <Trash2 size={13} />
              <span>삭제</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEditTask(task);
              }}
              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-md bg-primary text-on-primary text-xs font-semibold hover:opacity-90 cursor-pointer transition-opacity"
            >
              <Edit3 size={13} />
              <span>수정하기</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
