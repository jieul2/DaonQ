import type { QuestionData } from "@/components/admin/questionForm/types";

export interface SubjectInfo {
  name: string;
  total: number;
  activeCount: number;
  isActive: boolean;
  isAllActive: boolean;
}

export interface QuestionHistoryEntry {
  isCorrect: boolean;
  timestamp: string;
}

export interface QuestionItem extends Omit<QuestionData, "_id" | "questionNumber"> {
  _id: string;
  questionNumber: number;
  history?: QuestionHistoryEntry[];
}

export type TransferMode = "subject" | "examType";
export type ViewMode = "card" | "list";
export type SortOption = "default" | "attempts-desc" | "attempts-asc";

export function getPageNumbers(current: number, total: number): (number | string)[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  if (current <= 4) {
    return [1, 2, 3, 4, 5, "...", total];
  }
  if (current >= total - 3) {
    return [1, "...", total - 4, total - 3, total - 2, total - 1, total];
  }
  return [1, "...", current - 1, current, current + 1, "...", total];
}
