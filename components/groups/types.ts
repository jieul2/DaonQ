import type { ChatReaction } from "@/components/chat/types";

export interface GroupMember {
  email: string;
  name: string;
  role: "owner" | "admin" | "member";
  joinedAt: string;
}

export type SharedItemType =
  | "quiz"
  | "note"
  | "calendar"
  | "canvas"
  | "vocab"
  | "question_pack";

export interface SharedItem {
  type: SharedItemType;
  title: string;
  link: string;
  sharedBy: string;
  createdAt: string;
}

export interface GroupJoinRequest {
  email: string;
  name: string;
  message?: string;
  status: "pending" | "approved" | "rejected";
  requestedAt: string;
  reviewedAt?: string;
}

export interface GroupDetail {
  _id: string;
  name: string;
  description: string;
  ownerEmail: string;
  ownerName: string;
  inviteCode: string;
  category: string;
  members: GroupMember[];
  joinRequests?: GroupJoinRequest[];
  sharedItems: SharedItem[];
  channels: string[];
}

export interface GroupChatMsg {
  _id: string;
  channelName: string;
  senderEmail: string;
  senderName: string;
  content: string;
  reactions?: ChatReaction[];
  createdAt: string;
}

export const SHARED_TYPE_LABELS: Record<SharedItemType, string> = {
  quiz: "기출문제",
  note: "지식노트",
  calendar: "캘린더 일정",
  canvas: "아이디어 캔버스",
  vocab: "암기장",
  question_pack: "공유 문제 세트",
};
