export type ExamCountMode = "10" | "20" | "30" | "all";

export interface ShuffledOptionItem {
  text: string;
  originalIndex: number;
}

export interface ShuffledOptionEntry {
  options: string[];
  newCorrectAnswer: string[] | string;
}

export type ShuffledOptionsMap = Record<string, ShuffledOptionEntry>;

export interface ExamFilterSettings {
  countMode: ExamCountMode;
  unsolvedOnly: boolean;
  sequential: boolean;
}
