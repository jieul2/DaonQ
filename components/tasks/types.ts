export type TaskViewMode = "list" | "kanban" | "swimlane";

export interface TaskItem {
  id: string;
  categoryId: string;
  title: string;
  memo?: string;
  dueDate: string | null;
  completed: boolean;
  completedAt?: string | null;
  createdAt: string;
}

export interface CategoryItem {
  id: string;
  name: string;
}

export const DEFAULT_CATEGORIES: CategoryItem[] = [
  { id: "cat-today", name: "오늘" },
  { id: "cat-backlog", name: "분류" },
];
