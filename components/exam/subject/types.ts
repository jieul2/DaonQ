export interface SubjectSummary {
  subject: string;
  questionCount: number;
  examCount: number;
}

export interface ExamTypeSummary {
  examType: string;
  questionCount: number;
  coveredSubjects: string[];
}
