import type { QuestionRevision } from "@/lib/questionsClient";

export interface QuestionData {
  _id?: string;
  subject: string;
  examType: string;
  questionNumber: number | string;
  questionType: "multiple-choice" | "short-answer";
  title: string;
  codeSnippet?: string;
  imageUrl?: string;
  options?: string[];
  correctAnswer: string[];
  explanation?: string;
  isActive?: boolean;
  latestRevision?: QuestionRevision;
}

export interface QuestionFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  questionId?: string | null;
  initialData?: QuestionData | null;
  defaultSubject?: string;
  defaultExamType?: string;
  defaultQuestionNumber?: number | string;
  feedbackId?: string | null;
  apiEndpoint?: string;
  ownerEmail?: string;
  showRevisionOptions?: boolean;
  onSuccess?: (savedQuestion: QuestionData) => void;
  onResolveFeedback?: (feedbackId: string, replyMessage?: string) => Promise<void> | void;
}

export const defaultQuestionFormData = {
  subject: "",
  examType: "",
  questionNumber: "1",
  questionType: "multiple-choice" as "multiple-choice" | "short-answer",
  title: "",
  codeSnippet: "",
  imageUrl: "",
  options: ["", "", "", ""],
  correctAnswer: ["1"],
  currentTagInput: "",
  explanation: "",
  revisionSummary: "",
  revisionReason: "",
  publishToCommunity: false,
  existingRevision: null as QuestionRevision | null,
  showSnippetCard: false,
  showImageCard: false,
  showRevisionCard: false,
};

export type QuestionFormState = typeof defaultQuestionFormData;

export function parseCorrectAnswers(raw: unknown): string[] {
  if (Array.isArray(raw) && raw.length > 0) {
    const mapped = raw.map((item) => String(item).trim()).filter(Boolean);
    if (mapped.length > 0) return mapped;
  } else if (raw !== undefined && raw !== null && String(raw).trim() !== "") {
    const split = String(raw).split(",").map((s) => s.trim()).filter(Boolean);
    if (split.length > 0) return split;
  }
  return ["1"];
}
