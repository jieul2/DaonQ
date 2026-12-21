"use client";

import React from "react";
import { Plus } from "lucide-react";
import { GhostTaskCard, TaskCard } from "./TaskCard";
import type { CategoryItem, TaskItem } from "./types";

interface TaskKanbanBoardProps {
  categories: CategoryItem[];
  filteredTasks: TaskItem[];
  doneTasks: TaskItem[];
  showDoneColumn: boolean;
  olderDoneCount: number;
  draggingTaskId: string | null;
  draggingTask: TaskItem | null;
  dragOverColumnId: string | null;
  dragOverTargetIndex: number | null;
  onColumnDragOver: (e: React.DragEvent, colId: string, itemsCount: number) => void;
  onCardDragOver: (e: React.DragEvent, colId: string, index: number) => void;
  onDragStart: (e: React.DragEvent, taskId: string) => void;
  onDragEnd: () => void;
  onDrop: (e: React.DragEvent, targetColId: string) => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onEditTask: (task: TaskItem) => void;
  onViewTask: (task: TaskItem) => void;
  onCreateTask: (catId: string) => void;
  onClearOlderCompleted: () => void;
  onColumnContextMenu: (e: React.MouseEvent, category: CategoryItem) => void;
  onTaskContextMenu: (e: React.MouseEvent, task: TaskItem) => void;
}

export function TaskKanbanBoard({
  categories,
  filteredTasks,
  doneTasks,
  showDoneColumn,
  olderDoneCount,
  draggingTaskId,
  draggingTask,
  dragOverColumnId,
  dragOverTargetIndex,
  onColumnDragOver,
  onCardDragOver,
  onDragStart,
  onDragEnd,
  onDrop,
  onToggleTask,
  onDeleteTask,
  onEditTask,
  onViewTask,
  onCreateTask,
  onClearOlderCompleted,
  onColumnContextMenu,
  onTaskContextMenu,
}: TaskKanbanBoardProps) {
  return (
    <div
      className="grid gap-4 items-start"
      style={{
        gridTemplateColumns: `repeat(${categories.length + (showDoneColumn ? 1 : 0)}, minmax(280px, 1fr))`,
        overflowX: "auto",
      }}
    >
      {categories.map((cat, catIdx) => {
        const catTasks = filteredTasks.filter((t) => t.categoryId === cat.id && !t.completed);
        const isColumnOver = dragOverColumnId === cat.id;

        return (
          <div
            key={cat.id}
            onDragOver={(e) => onColumnDragOver(e, cat.id, catTasks.length)}
            onDragLeave={onDragEnd}
            onDrop={(e) => onDrop(e, cat.id)}
            onContextMenu={(e) => onColumnContextMenu(e, cat)}
            className={`rounded-lg p-3.5 flex flex-col justify-between min-h-[560px] bg-surface-container-lowest border transition-colors ${
              catIdx === 0 ? "border-dashed border-outline-variant" : "border-solid border-outline-variant"
            } ${isColumnOver ? "border-on-surface-variant/45 bg-surface-container-low/50" : ""}`}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-on-surface">{cat.name}</h2>
                  <span className="px-2 py-0.5 rounded text-xs font-mono font-medium bg-surface-container text-on-surface-variant tabular-nums">
                    {catTasks.length} / 20
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onCreateTask(cat.id)}
                  className="p-1 rounded text-on-surface-variant hover:text-on-surface cursor-pointer"
                  title="할일 추가"
                >
                  <Plus size={16} />
                </button>
              </div>

              <div className="space-y-2 max-h-[520px] overflow-y-auto pr-0.5">
                {catTasks.length === 0 && (!isColumnOver || dragOverTargetIndex !== 0) && (
                  <div className="py-12 text-center text-on-surface-variant text-xs font-light opacity-60">
                    비어 있음 · + 로 추가 · 여기로 드래그
                  </div>
                )}

                {catTasks.map((task, idx) => {
                  const isGhostHere =
                    isColumnOver && dragOverTargetIndex === idx && draggingTaskId !== task.id;

                  return (
                    <React.Fragment key={task.id}>
                      {isGhostHere && draggingTask && <GhostTaskCard task={draggingTask} />}
                      <div
                        onDragOver={(e) => onCardDragOver(e, cat.id, idx)}
                        className="transition-all"
                      >
                        <TaskCard
                          task={task}
                          categoryName={cat.name}
                          onToggleTask={onToggleTask}
                          onDeleteTask={onDeleteTask}
                          onEditTask={onEditTask}
                          onViewTask={onViewTask}
                          onDragStart={onDragStart}
                          onContextMenu={onTaskContextMenu}
                          isDragging={draggingTaskId === task.id}
                        />
                      </div>
                    </React.Fragment>
                  );
                })}

                {isColumnOver &&
                  (dragOverTargetIndex === catTasks.length ||
                    (catTasks.length === 0 && dragOverTargetIndex === 0)) &&
                  draggingTask &&
                  draggingTaskId !== draggingTask.id && <GhostTaskCard task={draggingTask} />}
              </div>
            </div>

            <div className="pt-3 mt-auto">
              <button
                type="button"
                onClick={() => onCreateTask(cat.id)}
                className="w-full py-2 bg-primary text-on-primary font-medium rounded-md transition-opacity hover:opacity-90 cursor-pointer flex items-center justify-center gap-1 text-xs"
              >
                <Plus size={14} />
                <span>할일 추가</span>
              </button>
            </div>
          </div>
        );
      })}

      {showDoneColumn && (
        <div
          onDragOver={(e) => onColumnDragOver(e, "done", doneTasks.length)}
          onDragLeave={onDragEnd}
          onDrop={(e) => onDrop(e, "done")}
          className={`rounded-lg p-3.5 flex flex-col justify-between min-h-[560px] bg-surface-container-lowest border border-dashed border-outline-variant transition-colors ${
            dragOverColumnId === "done" ? "border-on-surface-variant/45 bg-surface-container-low/50" : ""
          }`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm font-semibold text-on-surface">완료 보관함</h2>
                <span className="px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-surface-container text-on-surface-variant tabular-nums">
                  {doneTasks.length}
                </span>
              </div>
              {olderDoneCount > 0 && (
                <button
                  type="button"
                  onClick={onClearOlderCompleted}
                  className="text-[11px] font-medium text-on-surface-variant hover:text-error px-2 py-0.5 rounded bg-surface-container hover:bg-error/10 transition-colors cursor-pointer"
                  title="하루 이상 지난 완료 기록만 선택적으로 비웁니다"
                >
                  이전 기록 비우기 ({olderDoneCount})
                </button>
              )}
            </div>

            <div className="space-y-2 max-h-[520px] overflow-y-auto pr-0.5">
              {doneTasks.length === 0 && dragOverColumnId !== "done" && (
                <div className="py-12 ui-empty-state opacity-60">완료된 항목이 없습니다.</div>
              )}

              {doneTasks.map((task, idx) => {
                const isGhostHere =
                  dragOverColumnId === "done" &&
                  dragOverTargetIndex === idx &&
                  draggingTaskId !== task.id;
                const catName = categories.find((c) => c.id === task.categoryId)?.name || "일반";

                return (
                  <React.Fragment key={task.id}>
                    {isGhostHere && draggingTask && <GhostTaskCard task={draggingTask} />}
                    <div
                      onDragOver={(e) => onCardDragOver(e, "done", idx)}
                      className="transition-all"
                    >
                      <TaskCard
                        task={task}
                        categoryName={catName}
                        onToggleTask={onToggleTask}
                        onDeleteTask={onDeleteTask}
                        onEditTask={onEditTask}
                        onViewTask={onViewTask}
                        onDragStart={onDragStart}
                        onContextMenu={onTaskContextMenu}
                        isDragging={draggingTaskId === task.id}
                      />
                    </div>
                  </React.Fragment>
                );
              })}

              {dragOverColumnId === "done" &&
                dragOverTargetIndex === doneTasks.length &&
                draggingTask && <GhostTaskCard task={draggingTask} />}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
