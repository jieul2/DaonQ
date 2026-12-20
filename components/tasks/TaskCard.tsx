"use client";

import React, { useState } from "react";
import {
  CheckSquare,
  Square,
  Clock,
  Edit3,
  Trash2,
  ChevronDown,
  ChevronUp,
  Maximize2,
} from "lucide-react";
import { MarkdownRenderer } from "@/components/common/MarkdownRenderer";
import { stripMarkdown } from "@/lib/markdown";
import type { TaskItem } from "./types";

export function GhostTaskCard({ task }: { task: TaskItem }) {
  return (
    <div className="bg-surface-container-low/70 border border-dashed border-outline-variant p-3 rounded-lg opacity-80 space-y-1 select-none pointer-events-none transition-colors">
      <div className="flex items-center gap-2">
        <Square size={16} className="text-on-surface-variant/60 shrink-0" />
        <p className="text-sm font-semibold text-on-surface truncate">{task.title}</p>
      </div>
      <p className="text-xs text-on-surface-variant font-light pl-6">여기로 이동 예정</p>
    </div>
  );
}

export interface TaskCardProps {
  task: TaskItem;
  categoryName: string;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onEditTask: (task: TaskItem) => void;
  onViewTask?: (task: TaskItem) => void;
  onDragStart: (e: React.DragEvent, taskId: string) => void;
  onContextMenu?: (e: React.MouseEvent, task: TaskItem) => void;
  isDragging?: boolean;
}

export function TaskCard({
  task,
  onToggleTask,
  onDeleteTask,
  onEditTask,
  onViewTask,
  onDragStart,
  onContextMenu,
  isDragging,
}: TaskCardProps) {
  const [isMemoExpanded, setIsMemoExpanded] = useState(false);

  const hasMemo = Boolean(task.memo && task.memo.trim());
  const isLongMemo = Boolean(
    task.memo && (task.memo.length > 60 || task.memo.includes("\n"))
  );

  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, task.id)}
      onContextMenu={(e) => onContextMenu?.(e, task)}
      className={`group relative bg-surface-container-low hover:bg-surface-container border border-outline-variant p-3.5 rounded-lg transition-all cursor-grab active:cursor-grabbing select-none ${
        task.completed ? "opacity-60" : ""
      } ${isDragging ? "opacity-25 scale-95" : "opacity-100"}`}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => onToggleTask(task.id)}
          className="mt-0.5 text-primary hover:opacity-80 transition-colors cursor-pointer shrink-0"
          aria-label={task.completed ? "미완료로 변경" : "완료로 변경"}
        >
          {task.completed ? (
            <CheckSquare size={17} className="text-primary" />
          ) : (
            <Square size={17} className="text-on-surface-variant hover:text-on-surface" />
          )}
        </button>

        <div className="flex-1 min-w-0 space-y-1.5">
          <p
            onClick={() => onViewTask?.(task)}
            className={`text-sm font-semibold text-on-surface break-words leading-tight ${
              onViewTask ? "cursor-pointer hover:text-primary transition-colors" : ""
            } ${task.completed ? "line-through text-on-surface-variant font-light" : ""}`}
            title={onViewTask ? "클릭하여 상세 메모 보기" : undefined}
          >
            {task.title}
          </p>

          {hasMemo && (
            <div className="space-y-1">
              {isMemoExpanded ? (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="p-2.5 rounded-md bg-surface-container-lowest border border-outline-variant text-xs text-on-surface select-text cursor-text max-h-60 overflow-y-auto"
                >
                  <MarkdownRenderer content={task.memo || ""} className="text-xs leading-relaxed" />
                </div>
              ) : (
                <p
                  onClick={() => onViewTask?.(task)}
                  className={`text-xs text-on-surface-variant font-light line-clamp-2 break-words ${
                    onViewTask ? "cursor-pointer hover:text-on-surface transition-colors" : ""
                  }`}
                >
                  {stripMarkdown(task.memo || "")}
                </p>
              )}

              {(isLongMemo || onViewTask) && (
                <div
                  className="flex items-center gap-2 pt-0.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  {isLongMemo && (
                    <button
                      type="button"
                      onClick={() => setIsMemoExpanded((v) => !v)}
                      className="inline-flex items-center gap-0.5 text-[11px] font-medium text-primary hover:underline cursor-pointer"
                    >
                      {isMemoExpanded ? (
                        <>
                          <ChevronUp size={12} />
                          <span>메모 접기</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown size={12} />
                          <span>메모 펼치기</span>
                        </>
                      )}
                    </button>
                  )}
                  {onViewTask && (
                    <button
                      type="button"
                      onClick={() => onViewTask(task)}
                      className="inline-flex items-center gap-0.5 text-[11px] font-medium text-on-surface-variant hover:text-primary cursor-pointer"
                    >
                      <Maximize2 size={10} />
                      <span>상세 보기</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center gap-2 pt-0.5 text-xs text-on-surface-variant font-light">
            <span className="flex items-center gap-1 font-mono">
              <Clock size={11} />
              <span>{task.dueDate ? task.dueDate : "기한 없음"}</span>
            </span>
          </div>
        </div>

        <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onEditTask(task)}
            className="p-1 text-on-surface-variant hover:text-on-surface rounded cursor-pointer"
            title="수정"
          >
            <Edit3 size={14} />
          </button>
          <button
            type="button"
            onClick={() => onDeleteTask(task.id)}
            className="p-1 text-on-surface-variant hover:text-destructive rounded cursor-pointer"
            title="삭제"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
