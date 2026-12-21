export interface GroupSummary {
  _id: string;
  name: string;
  category: string;
}

export const CHAT_CHANNELS = [
  "전체 라운지",
  "기출 풀이 Q&A",
  "공부 인증",
  "스터디 모집",
] as const;

export const DEFAULT_CHAT_CHANNEL = CHAT_CHANNELS[0];
