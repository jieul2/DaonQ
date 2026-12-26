export type VocabStudyTab = "list" | "flashcard" | "exam";
export type VocabExamMode = "worksheet" | "quiz";
export type VocabBlankMode = "en_to_ko" | "ko_to_en" | "mixed";

export interface VocabEntry {
  _id?: string;
  term: string;
  meaning: string;
  example?: string;
  note?: string;
}

export interface VocabSetItem {
  _id: string;
  title: string;
  description: string;
  category: string;
  scope: "global" | "personal";
  ownerEmail: string;
  isPublished: boolean;
  entries: VocabEntry[];
  accessRole?: "owner" | "editor" | "viewer" | "global";
  isSharedWithMe?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface VocabWorksheetItem {
  index: number;
  entryId: string;
  term: string;
  meaning: string;
  promptSide: "term" | "meaning";
  userAnswer?: string;
  ocrText?: string;
  isCorrect?: boolean | null;
}

export interface VocabWorksheetDoc {
  _id: string;
  sheetCode: string;
  userEmail: string;
  setId: string;
  setTitle: string;
  mode: VocabBlankMode;
  items: VocabWorksheetItem[];
  score?: {
    correct: number;
    total: number;
    accuracy: number;
  } | null;
  gradedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface VocabProgressState {
  mastered: boolean;
  recentResults: boolean[]; // 최근 최대 5회 (true: 정답, false: 오답)
}

export type VocabProgressMap = Record<string, VocabProgressState>;

export function getVocabEntryKey(entry: { _id?: string; entryId?: string; term: string }): string {
  return (entry._id || entry.entryId || entry.term || "").trim();
}

export const VOCAB_CATEGORIES = ["단어", "숙어", "단어/숙어", "토익/시험", "비즈니스", "회화", "기타"];
