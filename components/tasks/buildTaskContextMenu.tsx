"use client";

import { CheckCircle2, CheckSquare, Circle, Copy, Edit3, Eye, Plus, Trash2 } from "lucide-react";
import { toast } from "@/lib/toast";
import type { ContextMenuHeader, ContextMenuSection } from "@/components/common/ContextMenu";
import type { CategoryItem, TaskItem } from "./types";

export type TaskContextTarget =
  | { kind: "task"; task: TaskItem }
  | { kind: "column"; category: CategoryItem };

interface BuildTaskContextMenuParams {
  target: TaskContextTarget | null;
  categories: CategoryItem[];
  tasks: TaskItem[];
  showDoneColumn: boolean;
  onPersistTasks: (next: TaskItem[]) => void;
  onToggleTask: (taskId: string) => void;
  onViewTask: (task: TaskItem) => void;
  onEditTask: (task: TaskItem) => void;
  onDeleteTask: (taskId: string) => void;
  onCreateTask: (catId: string) => void;
  onToggleShowDone: () => void;
}

export function buildTaskContextMenu({
  target,
  categories,
  tasks,
  showDoneColumn,
  onPersistTasks,
  onToggleTask,
  onViewTask,
  onEditTask,
  onDeleteTask,
  onCreateTask,
  onToggleShowDone,
}: BuildTaskContextMenuParams): {
  header?: ContextMenuHeader;
  sections: ContextMenuSection[];
} {
  if (!target) return { sections: [] };

  if (target.kind === "task") {
    const task = target.task;
    const currentCat = categories.find((c) => c.id === task.categoryId);
    return {
      header: {
        title: task.title,
        subtitle: task.memo || undefined,
        badge: task.completed ? "완료됨" : "진행중",
        metaChips: [
          { label: "카테고리", value: currentCat?.name || "일반" },
          { label: "마감", value: task.dueDate || "기한 없음" },
        ],
      },
      sections: [
        {
          id: "task-category-pills",
          items: [
            {
              type: "pills",
              id: "move-category",
              label: "카테고리 이동",
              activeId: task.categoryId,
              options: categories.map((c) => ({
                id: c.id,
                label: c.name,
                onSelect: () => {
                  if (task.categoryId === c.id && !task.completed) return;
                  const updated = tasks.map((t) =>
                    t.id === task.id
                      ? { ...t, categoryId: c.id, completed: false, completedAt: null }
                      : t
                  );
                  onPersistTasks(updated);
                  toast.success(`'${c.name}'(으)로 이동했습니다.`);
                },
              })),
            },
          ],
        },
        {
          id: "task-actions",
          items: [
            {
              id: "toggle-task-done",
              label: task.completed ? "미완료로 복원" : "완료 처리하기",
              icon: task.completed ? (
                <Circle size={14} className="text-on-surface-variant" />
              ) : (
                <CheckCircle2 size={14} className="text-emerald-500" />
              ),
              onClick: () => onToggleTask(task.id),
            },
            {
              id: "view-task-memo",
              label: "상세 메모 보기",
              icon: <Eye size={14} className="text-primary" />,
              variant: "primary",
              onClick: () => onViewTask(task),
            },
            {
              id: "edit-task",
              label: "할일 수정",
              icon: <Edit3 size={14} className="text-primary" />,
              onClick: () => onEditTask(task),
            },
            {
              id: "duplicate-task",
              label: "할일 카드 복제",
              icon: <Copy size={14} />,
              onClick: () => {
                const cloned: TaskItem = {
                  ...task,
                  id: `task-${Date.now()}`,
                  title: `${task.title} (복사본)`,
                  completed: false,
                  completedAt: null,
                  createdAt: new Date().toISOString().slice(0, 10),
                };
                onPersistTasks([...tasks, cloned]);
                toast.success("할일 카드를 복제했습니다.");
              },
            },
            {
              id: "delete-task",
              label: "할일 삭제",
              icon: <Trash2 size={14} />,
              variant: "danger",
              onClick: () => onDeleteTask(task.id),
            },
          ],
        },
      ],
    };
  }

  const col = target.category;
  const colCount = tasks.filter((t) => t.categoryId === col.id && !t.completed).length;
  return {
    header: {
      title: col.name,
      badge: `${colCount}건 진행중`,
      subtitle: "우클릭으로 카드를 빠르게 생성할 수 있습니다",
    },
    sections: [
      {
        id: "col-actions",
        items: [
          {
            id: "create-task-in-col",
            label: `'${col.name}'에 새 할일 카드 생성`,
            icon: <Plus size={14} className="text-primary" />,
            variant: "primary",
            onClick: () => onCreateTask(col.id),
          },
          {
            id: "toggle-done-board",
            label: showDoneColumn ? "완료 보관함 보드 숨기기" : "완료 보관함 보드 보기",
            icon: <CheckSquare size={14} />,
            onClick: onToggleShowDone,
          },
        ],
      },
    ],
  };
}
