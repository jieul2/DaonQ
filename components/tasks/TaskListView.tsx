"use client";

import React, { useMemo, useState } from "react";
import { CheckSquare, Clock, Edit3, FileText, Square, Trash2 } from "lucide-react";
import { Pagination } from "@/components/common/Pagination";
import { stripMarkdown } from "@/lib/markdown";
import type { CategoryItem, TaskItem } from "./types";

interface TaskListViewProps {
  categories: CategoryItem[];
  tasks: TaskItem[];
  showDone: boolean;
  olderDoneCount: number;
  onToggleTask: (taskId: string) => void;
  onChangeCategory: (taskId: string, categoryId: string) => void;
  onViewTask: (task: TaskItem) => void;
  onEditTask: (task: TaskItem) => void;
  onDeleteTask: (taskId: string) => void;
  onClearOlderCompleted: () => void;
  onTaskContextMenu: (e: React.MouseEvent, task: TaskItem) => void;
}

const PAGE_SIZE = 15;

function getTodayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

export function TaskListView({
  categories,
  tasks,
  showDone,
  olderDoneCount,
  onToggleTask,
  onChangeCategory,
  onViewTask,
  onEditTask,
  onDeleteTask,
  onClearOlderCompleted,
  onTaskContextMenu,
}: TaskListViewProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const todayStr = getTodayStr();

  const visibleTasks = useMemo(() => {
    const base = showDone ? tasks : tasks.filter((t) => !t.completed);
    const byCat =
      categoryFilter === "all" ? base : base.filter((t) => t.categoryId === categoryFilter);
    return [...byCat].sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
      if (a.dueDate) return -1;
      if (b.dueDate) return 1;
      return 0;
    });
  }, [tasks, showDone, categoryFilter]);

  const totalPages = Math.max(1, Math.ceil(visibleTasks.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedTasks = useMemo(
    () => visibleTasks.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [visibleTasks, safePage]
  );

  const handleFilterChange = (catId: string) => {
    setCategoryFilter(catId);
    setCurrentPage(1);
  };

  return (
    <div className="space-y-3">
      {/* 카테고리 언더라인 탭 */}
      <div className="flex items-center justify-between gap-2 border-b border-outline-variant overflow-x-auto no-scrollbar scrollbar-none">
        <div className="flex items-center gap-4 shrink-0">
          <button
            type="button"
            onClick={() => handleFilterChange("all")}
            className={`pb-2 text-xs border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap ${
              categoryFilter === "all"
                ? "border-primary text-primary font-semibold"
                : "border-transparent text-on-surface-variant hover:text-on-surface"
            }`}
          >
            전체
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleFilterChange(cat.id)}
              className={`pb-2 text-xs border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap ${
                categoryFilter === cat.id
                  ? "border-primary text-primary font-semibold"
                  : "border-transparent text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {showDone && olderDoneCount > 0 && (
          <button
            type="button"
            onClick={onClearOlderCompleted}
            className="pb-1.5 text-[11px] text-on-surface-variant hover:text-error cursor-pointer shrink-0 whitespace-nowrap"
          >
            이전 완료 정리 ({olderDoneCount})
          </button>
        )}
      </div>

      {visibleTasks.length === 0 ? (
        <div className="rounded-lg border border-dashed border-outline-variant bg-surface-container-lowest px-6 py-16 text-center text-sm text-on-surface-variant">
          표시할 할일이 없습니다.
        </div>
      ) : (
        <div className="rounded-lg border border-outline-variant bg-surface-container-lowest overflow-hidden">
          <div className="hidden md:grid grid-cols-12 gap-3 px-4 py-2 bg-surface-container-low border-b border-outline-variant text-xs font-medium text-on-surface-variant">
            <div className="col-span-6">할일</div>
            <div className="col-span-2">카테고리</div>
            <div className="col-span-2">기한</div>
            <div className="col-span-2 text-right">관리</div>
          </div>

          <div className="divide-y divide-outline-variant">
            {pagedTasks.map((task) => {
              const hasMemo = Boolean(task.memo && task.memo.trim());
              const memoSnippet = hasMemo ? stripMarkdown(task.memo || "").slice(0, 60) : "";
              const isOverdue = Boolean(!task.completed && task.dueDate && task.dueDate < todayStr);

              return (
                <div
                  key={task.id}
                  onClick={() => onViewTask(task)}
                  onContextMenu={(e) => onTaskContextMenu(e, task)}
                  className={`group grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-3 px-4 py-2.5 items-center hover:bg-surface-container-low transition-colors cursor-pointer ${
                    task.completed ? "opacity-60" : ""
                  }`}
                >
                  <div className="md:col-span-6 flex items-center gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleTask(task.id);
                      }}
                      aria-label={task.completed ? "미완료로 변경" : "완료로 변경"}
                      className="text-on-surface-variant hover:text-primary cursor-pointer shrink-0"
                    >
                      {task.completed ? (
                        <CheckSquare size={16} className="text-primary" />
                      ) : (
                        <Square size={16} />
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`text-sm font-medium truncate transition-colors ${
                            task.completed
                              ? "line-through text-on-surface-variant"
                              : "text-on-surface group-hover:text-primary"
                          }`}
                        >
                          {task.title}
                        </span>
                        {hasMemo && (
                          <FileText
                            size={12}
                            className="text-on-surface-variant/70 shrink-0"
                            aria-label="메모 있음"
                          />
                        )}
                      </div>
                      {memoSnippet && (
                        <p className="text-xs text-on-surface-variant truncate">{memoSnippet}</p>
                      )}
                    </div>
                  </div>

                  <div className="md:col-span-2 pl-6 md:pl-0" onClick={(e) => e.stopPropagation()}>
                    <select
                      value={task.categoryId}
                      onChange={(e) => onChangeCategory(task.id, e.target.value)}
                      aria-label={`${task.title} 카테고리 변경`}
                      className="px-2 py-1 rounded border border-outline-variant bg-surface-container-lowest text-xs text-on-surface focus:outline-none focus:border-primary cursor-pointer"
                    >
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-2 pl-6 md:pl-0">
                    {task.dueDate ? (
                      <span
                        className={`inline-flex items-center gap-1 text-xs tabular-nums ${
                          isOverdue ? "text-error font-medium" : "text-on-surface-variant"
                        }`}
                      >
                        <Clock size={12} />
                        <span>{task.dueDate}</span>
                      </span>
                    ) : (
                      <span className="text-xs text-on-surface-variant/60">-</span>
                    )}
                  </div>

                  <div
                    className="md:col-span-2 flex items-center md:justify-end gap-1 pl-6 md:pl-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => onEditTask(task)}
                      className="p-1.5 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container cursor-pointer"
                      title="수정"
                      aria-label="할일 수정"
                    >
                      <Edit3 size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      className="p-1.5 rounded text-on-surface-variant hover:text-error hover:bg-error/10 cursor-pointer"
                      title="삭제"
                      aria-label="할일 삭제"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <Pagination
        currentPage={safePage}
        totalItems={visibleTasks.length}
        pageSize={PAGE_SIZE}
        onPageChange={setCurrentPage}
      />
    </div>
  );
}
