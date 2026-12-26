export interface AdminQuestionAccessPair {
  subject: string;
  examType: string;
}

export interface AdminQuestionCatalogSubject {
  subject: string;
  examTypes: Array<{ examType: string; questionCount: number }>;
  totalQuestions: number;
}

export type AdminQuestionAccessRequestStatus =
  | "pending"
  | "approved"
  | "modified"
  | "rejected"
  | "revoked";

export interface AdminQuestionAccessHistoryEntry {
  status: AdminQuestionAccessRequestStatus;
  grantAll: boolean;
  grantedPairs: AdminQuestionAccessPair[];
  adminNote?: string;
  updatedBy?: string;
  updatedAt: string;
}

export interface AdminQuestionAccessRequest {
  _id: string;
  userEmail: string;
  userName: string;
  requestedMessage?: string;
  status: AdminQuestionAccessRequestStatus;
  grantedPairs?: AdminQuestionAccessPair[];
  grantAll?: boolean;
  adminNote?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
  history?: AdminQuestionAccessHistoryEntry[];
}

export interface AdminQuestionAccessGrant {
  _id: string;
  userEmail: string;
  userName: string;
  grantAll: boolean;
  grants: AdminQuestionAccessPair[];
  note?: string;
  updatedBy?: string;
  updatedAt?: string;
}

export interface GrantEditorTarget {
  mode: "approve" | "grant";
  requestId?: string;
  userEmail: string;
  userName: string;
  requestedMessage?: string;
  initialGrantAll: boolean;
  initialGrants: AdminQuestionAccessPair[];
  initialNote: string;
}
