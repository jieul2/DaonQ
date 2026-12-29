"use client";

import React from "react";
import { CheckSquare, Clock, Edit3, FileText, Square, Trash2 } from "lucide-react";
import type { TaskItem } from "./types";

function getTodayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

export function GhostTaskCard({ task }: { task: TaskItem }) {
  return (
    <div className="bg-primary/5 border border-dashed border-primary/60 px-3 py-2 rounded-md opacity-90 select-none pointer-events-none">
      <div className="flex items-center gap-2">
        <Square size={14} className="text-primary/70 shrink-0" />
        <p className="text-sm font-medium text-on-surface truncate">{task.title}</p>
      </div>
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
  const hasMemo = Boolean(task.memo && task.memo.trim());
  const isOverdue = Boolean(!task.completed && task.dueDate && task.dueDate < getTodayStr());

  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, task.id)}
      onClick={() => onViewTask?.(task)}
      onContextMenu={(e) => onContextMenu?.(e, task)}
      className={`group relative bg-surface-container-low/70 hover:bg-surface-container-low border border-outline-variant hover:border-primary/40 px-3 py-2.5 rounded-md transition-colors cursor-pointer select-none ${
        task.completed ? "opacity-60" : ""
      } ${isDragging ? "opacity-30 border-dashed" : ""}`}
    >
      <div className="flex items-start gap-2.5">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleTask(task.id);
          }}
          className="mt-0.5 text-on-surface-variant hover:text-primary transition-colors cursor-pointer shrink-0"
          aria-label={task.completed ? "미완료로 변경" : "완료로 변경"}
        >
          {task.completed ? (
            <CheckSquare size={15} className="text-primary" />
          ) : (
            <Square size={15} />
          )}
        </button>

        <div className="flex-1 min-w-0 space-y-1.5">
          <p
            className={`text-sm font-medium leading-snug line-clamp-2 break-words ${
              task.completed
                ? "line-through text-on-surface-variant"
                : "text-on-surface group-hover:text-primary transition-colors"
            }`}
          >
            {task.title}
          </p>

          {(task.dueDate || hasMemo) && (
            <div className="flex items-center gap-2.5 text-[11px] text-on-surface-variant">
              {task.dueDate && (
                <span
                  className={`inline-flex items-center gap-1 tabular-nums ${
                    isOverdue ? "text-error font-medium" : ""
                  }`}
                >
                  <Clock size={11} />
                  <span>{task.dueDate.slice(5)}</span>
                </span>
              )}
              {hasMemo && (
                <span className="inline-flex items-center gap-0.5" title="메모 있음">
                  <FileText size={11} />
                  <span>메모</span>
                </span>
              )}
            </div>
          )}
        </div>

        <div
          className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex items-center gap-0.5 shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => onEditTask(task)}
            className="p-1 text-on-surface-variant hover:text-on-surface rounded cursor-pointer"
            title="수정"
            aria-label="할일 수정"
          >
            <Edit3 size={12} />
          </button>
          <button
            type="button"
            onClick={() => onDeleteTask(task.id)}
            className="p-1 text-on-surface-variant hover:text-error rounded cursor-pointer"
            title="삭제"
            aria-label="할일 삭제"
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>
    </div>
  );
}
