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
      className="grid gap-3.5 items-start"
      style={{
        gridTemplateColumns: `repeat(${categories.length + (showDoneColumn ? 1 : 0)}, minmax(260px, 1fr))`,
        overflowX: "auto",
      }}
    >
      {categories.map((cat) => {
        const catTasks = filteredTasks.filter((t) => t.categoryId === cat.id && !t.completed);
        const isColumnOver = dragOverColumnId === cat.id;

        return (
          <div
            key={cat.id}
            onDragOver={(e) => onColumnDragOver(e, cat.id, catTasks.length)}
            onDragLeave={onDragEnd}
            onDrop={(e) => onDrop(e, cat.id)}
            onContextMenu={(e) => onColumnContextMenu(e, cat)}
            className={`rounded-lg p-2.5 flex flex-col min-h-[480px] bg-surface-container-lowest border transition-colors ${
              isColumnOver ? "border-primary/60 bg-primary/[0.02]" : "border-outline-variant"
            }`}
          >
            <div className="flex items-center justify-between px-1 pb-2 mb-2 border-b border-outline-variant">
              <div className="flex items-center gap-2 min-w-0">
                <h2 className="text-sm font-semibold text-on-surface truncate">{cat.name}</h2>
                <span className="px-1.5 py-0.5 rounded text-[11px] bg-surface-container text-on-surface-variant tabular-nums">
                  {catTasks.length}
                </span>
              </div>

              <button
                type="button"
                onClick={() => onCreateTask(cat.id)}
                className="p-1 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container cursor-pointer"
                title="할일 추가"
                aria-label={`${cat.name}에 할일 추가`}
              >
                <Plus size={14} />
              </button>
            </div>

            <div className="space-y-2 flex-1 max-h-[560px] overflow-y-auto pr-0.5">
              {catTasks.length === 0 && (!isColumnOver || dragOverTargetIndex !== 0) && (
                <div className="py-10 text-center text-on-surface-variant text-xs border border-dashed border-outline-variant rounded-md">
                  항목 없음
                </div>
              )}

              {catTasks.map((task, idx) => {
                const isGhostHere =
                  isColumnOver && dragOverTargetIndex === idx && draggingTaskId !== task.id;

                return (
                  <React.Fragment key={task.id}>
                    {isGhostHere && draggingTask && <GhostTaskCard task={draggingTask} />}
                    <div onDragOver={(e) => onCardDragOver(e, cat.id, idx)}>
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

            <button
              type="button"
              onClick={() => onCreateTask(cat.id)}
              className="mt-2 w-full py-1.5 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low text-xs font-medium rounded-md transition-colors flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus size={13} />
              <span>추가</span>
            </button>
          </div>
        );
      })}

      {showDoneColumn && (
        <div
          onDragOver={(e) => onColumnDragOver(e, "done", doneTasks.length)}
          onDragLeave={onDragEnd}
          onDrop={(e) => onDrop(e, "done")}
          className={`rounded-lg p-2.5 flex flex-col min-h-[480px] bg-surface-container-lowest border border-dashed transition-colors ${
            dragOverColumnId === "done"
              ? "border-primary/60 bg-primary/[0.02]"
              : "border-outline-variant"
          }`}
        >
          <div className="flex items-center justify-between gap-2 px-1 pb-2 mb-2 border-b border-outline-variant">
            <div className="flex items-center gap-1.5">
              <h2 className="text-sm font-semibold text-on-surface">완료</h2>
              <span className="px-1.5 py-0.5 rounded text-[11px] bg-surface-container text-on-surface-variant tabular-nums">
                {doneTasks.length}
              </span>
            </div>
            {olderDoneCount > 0 && (
              <button
                type="button"
                onClick={onClearOlderCompleted}
                className="text-[11px] text-on-surface-variant hover:text-error cursor-pointer"
              >
                이전 정리 ({olderDoneCount})
              </button>
            )}
          </div>

          <div className="space-y-2 flex-1 max-h-[560px] overflow-y-auto pr-0.5">
            {doneTasks.length === 0 && dragOverColumnId !== "done" && (
              <div className="py-10 text-center text-on-surface-variant text-xs">
                완료된 항목 없음
              </div>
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
                  <div onDragOver={(e) => onCardDragOver(e, "done", idx)}>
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
      )}
    </div>
  );
}
