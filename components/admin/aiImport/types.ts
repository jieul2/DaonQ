export interface AIParsedQuestion {
  questionNumber: number;
  questionText: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  subject: string;
  examType: string;
  isValid: boolean;
}

export interface AIQuestionImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultSubject?: string;
  defaultExamType?: string;
  subjectsList?: string[];
  examTypesList?: string[];
}
