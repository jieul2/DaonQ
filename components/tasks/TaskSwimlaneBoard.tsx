"use client";

import React from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { TaskCard } from "./TaskCard";
import type { CategoryItem, TaskItem } from "./types";

interface TaskSwimlaneBoardProps {
  categories: CategoryItem[];
  filteredTasks: TaskItem[];
  collapsedLanes: Record<string, boolean>;
  draggingTaskId: string | null;
  onToggleLane: (catId: string) => void;
  onCreateTask: (catId: string) => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onEditTask: (task: TaskItem) => void;
  onViewTask: (task: TaskItem) => void;
  onDragStart: (e: React.DragEvent, taskId: string) => void;
  onTaskContextMenu: (e: React.MouseEvent, task: TaskItem) => void;
}

export function TaskSwimlaneBoard({
  categories,
  filteredTasks,
  collapsedLanes,
  draggingTaskId,
  onToggleLane,
  onCreateTask,
  onToggleTask,
  onDeleteTask,
  onEditTask,
  onViewTask,
  onDragStart,
  onTaskContextMenu,
}: TaskSwimlaneBoardProps) {
  return (
    <div className="space-y-3">
      {categories.map((cat) => {
        const catTasks = filteredTasks.filter((t) => t.categoryId === cat.id);
        const isCollapsed = !!collapsedLanes[cat.id];
        const completedCount = catTasks.filter((t) => t.completed).length;

        return (
          <div
            key={cat.id}
            className="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden"
          >
            <div
              onClick={() => onToggleLane(cat.id)}
              className="p-3 bg-surface-container-low hover:bg-surface-container transition-colors cursor-pointer flex items-center justify-between border-b border-outline-variant"
            >
              <div className="flex items-center gap-2">
                <button type="button" className="text-on-surface-variant hover:text-on-surface">
                  {isCollapsed ? <ChevronRight size={15} /> : <ChevronDown size={15} />}
                </button>
                <h2 className="text-xs font-semibold text-on-surface">{cat.name}</h2>
                <span className="text-[11px] font-mono text-on-surface-variant font-light tabular-nums">
                  ({completedCount}/{catTasks.length})
                </span>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onCreateTask(cat.id);
                }}
                className="px-2.5 py-1 bg-surface-container hover:bg-surface-container-high rounded text-xs font-medium text-on-surface cursor-pointer"
              >
                + 할일 추가
              </button>
            </div>

            {!isCollapsed && (
              <div className="p-3 space-y-2">
                {catTasks.length === 0 ? (
                  <div className="py-4 ui-empty-state">등록된 할일이 없습니다.</div>
                ) : (
                  catTasks.map((task) => (
                    <TaskCard
                      key={task.id}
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
                  ))
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
