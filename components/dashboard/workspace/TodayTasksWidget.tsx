"use client";

import React from "react";
import Link from "next/link";
import { CheckSquare, Square } from "lucide-react";
import { CustomScrollArea } from "@/components/common/CustomScrollArea";
import type { DashboardTaskItem } from "./types";

interface TodayTasksWidgetProps {
  tasks: DashboardTaskItem[];
  archivedDoneCount: number;
  newTaskInput: string;
  setNewTaskInput: (v: string) => void;
  onAddTask: (e: React.FormEvent) => void;
  onToggleTask: (id: string) => void;
  onContextMenuTask?: (e: React.MouseEvent, task: DashboardTaskItem) => void;
}

export function TodayTasksWidget({
  tasks,
  archivedDoneCount,
  newTaskInput,
  setNewTaskInput,
  onAddTask,
  onToggleTask,
  onContextMenuTask,
}: TodayTasksWidgetProps) {
  return (
    <div className="flex flex-col justify-between h-full gap-2.5">
      <CustomScrollArea className="flex-1 min-h-0" viewportClassName="divide-y divide-outline-variant/50 pr-1.5">
        {tasks.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center ui-empty-state py-8 gap-1.5">
            <span>오늘 남은 할 일이 없습니다.</span>
            {archivedDoneCount > 0 && (
              <Link
                href="/tasks"
                className="text-xs text-primary hover:underline font-medium"
              >
                이전 완료 {archivedDoneCount}건 보기
              </Link>
            )}
          </div>
        ) : (
          <>
            {tasks.map((task) => (
              <div
                key={task.id}
                onClick={() => onToggleTask(task.id)}
                onContextMenu={(e) => onContextMenuTask?.(e, task)}
                className="flex items-center gap-2.5 py-2.5 px-1.5 -mx-1.5 rounded-md hover:bg-surface-container-low/60 cursor-pointer text-sm transition-colors"
              >
                {task.done ? (
                  <CheckSquare size={15} className="text-primary shrink-0" />
                ) : (
                  <Square size={15} className="text-on-surface-variant/70 shrink-0" />
                )}
                <span
                  className={`truncate ${
                    task.done
                      ? "line-through text-on-surface-variant/55"
                      : "text-on-surface font-medium"
                  }`}
                >
                  {task.text}
                </span>
              </div>
            ))}
            {archivedDoneCount > 0 && (
              <div className="pt-2 flex items-center justify-between text-[11px] text-on-surface-variant">
                <span>이전 완료 {archivedDoneCount}건</span>
                <Link href="/tasks" className="text-primary font-medium hover:underline">
                  기록 보기
                </Link>
              </div>
            )}
          </>
        )}
      </CustomScrollArea>

      <form onSubmit={onAddTask} className="flex items-center gap-2 pt-2 border-t border-outline-variant/60">
        <input
          type="text"
          value={newTaskInput}
          onChange={(e) => setNewTaskInput(e.target.value)}
          placeholder="할 일 입력 후 Enter"
          className="flex-1 min-w-0 px-3 py-1.5 bg-surface-container-low/70 border border-outline-variant rounded-md text-xs sm:text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        />
        <button
          type="submit"
          className="px-3 py-1.5 bg-primary text-on-primary font-semibold rounded-md text-xs hover:opacity-90 shrink-0 cursor-pointer transition-opacity"
        >
          추가
        </button>
      </form>
    </div>
  );
}
