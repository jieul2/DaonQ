export interface CommentData {
  id: string;
  authorEmail: string;
  authorName: string;
  content: string;
  createdAt: string;
}

export interface PostData {
  _id: string;
  authorEmail: string;
  authorName: string;
  category:
    | "공지"
    | "자유"
    | "질문답변"
    | "정보공유"
    | "일상·라이프"
    | "프로젝트"
    | "스터디모집"
    | "시험후기";
  title: string;
  content: string;
  tags: string[];
  views: number;
  likes: string[];
  comments: CommentData[];
  linkedCalendarDate?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export const BOARD_DEFAULT_CATEGORIES = [
  "전체",
  "공지",
  "자유",
  "질문답변",
  "정보공유",
  "일상·라이프",
  "프로젝트",
  "스터디모집",
  "시험후기",
];
