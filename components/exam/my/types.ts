export interface PersonalQuestionItem {
  _id: string;
  scope?: "personal";
  ownerEmail: string;
  ownerName?: string;
  subject: string;
  examType: string;
  questionNumber: number;
  questionType: "multiple-choice" | "short-answer";
  title: string;
  codeSnippet?: string;
  imageUrl?: string;
  options?: string[];
  correctAnswer: string[];
  explanation?: string;
}

export interface PersonalQuestionPack {
  packKey: string;
  ownerEmail: string;
  ownerName: string;
  subject: string;
  examType: string;
  relation: "mine" | "shared";
  permission: "owner" | "editor" | "viewer";
  questionCount: number;
  questions: PersonalQuestionItem[];
}
