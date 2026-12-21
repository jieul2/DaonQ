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

// 오늘 할일 위젯 (미완료 + 오늘 완료 항목만 표시, 어제 이전 완료는 보관함 링크)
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
    <div className="flex flex-col justify-between h-full space-y-2">
      <CustomScrollArea className="flex-1 min-h-0" viewportClassName="space-y-1.5 pr-1.5">
        {tasks.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center ui-empty-state py-8 gap-1">
            <span>오늘 남은 할일이 없습니다.</span>
            {archivedDoneCount > 0 && (
              <Link
                href="/tasks"
                className="text-[11px] text-primary hover:underline font-medium"
              >
                어제 이전 완료 {archivedDoneCount}건 전체 보기 →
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
                className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-surface-container-low cursor-pointer text-xs sm:text-sm transition-colors"
              >
                {task.done ? (
                  <CheckSquare size={15} className="text-primary shrink-0" />
                ) : (
                  <Square size={15} className="text-on-surface-variant shrink-0" />
                )}
                <span
                  className={`truncate ${
                    task.done
                      ? "line-through text-on-surface-variant/50"
                      : "text-on-surface font-medium"
                  }`}
                >
                  {task.text}
                </span>
              </div>
            ))}
            {archivedDoneCount > 0 && (
              <div className="pt-1.5 px-1.5 flex items-center justify-between text-[11px] text-on-surface-variant border-t border-outline-variant/50">
                <span>이전 완료 {archivedDoneCount}건 보관 중</span>
                <Link href="/tasks" className="text-primary font-semibold hover:underline">
                  기록 보기 →
                </Link>
              </div>
            )}
          </>
        )}
      </CustomScrollArea>

      {/* 할일 인라인 퀵 추가 */}
      <form onSubmit={onAddTask} className="flex items-center gap-2 pt-1">
        <input
          type="text"
          value={newTaskInput}
          onChange={(e) => setNewTaskInput(e.target.value)}
          placeholder="할일 빠르게 추가 후 Enter"
          className="flex-1 px-3 py-1.5 bg-surface-container-low border border-outline-variant rounded-lg text-xs sm:text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary font-medium"
        />
        <button
          type="submit"
          className="px-3 py-1.5 bg-primary text-on-primary font-bold rounded-lg text-xs sm:text-sm hover:opacity-90 shrink-0 cursor-pointer shadow-xs"
        >
          추가
        </button>
      </form>
    </div>
  );
}
