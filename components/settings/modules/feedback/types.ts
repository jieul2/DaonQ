export interface FeedbackItem {
  _id: string;
  userEmail: string;
  userName: string;
  type: "bug" | "feature" | "inquiry" | "feedback" | "report";
  title: string;
  content: string;
  rating?: number;
  status: "pending" | "in_progress" | "resolved" | "dismissed";
  adminReply?: string;
  repliedAt?: string;
  createdAt: string;
  questionId?: string;
  subject?: string;
  examType?: string;
  questionNumber?: number;
  reportId?: string;
}

export interface FeedbackCounts {
  activeCount: number;
  completedCount: number;
  allCount: number;
  pendingCount: number;
  inProgressCount: number;
  resolvedCount: number;
}
