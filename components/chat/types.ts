export interface ChatReaction {
  emoji: string;
  users: string[];
}

export interface ChatMessageItem {
  _id: string;
  groupId?: string;
  channelName?: string;
  senderEmail: string;
  senderName: string;
  content: string;
  reactions?: ChatReaction[];
  createdAt: string;
}

export const CHAT_QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "🎉", "🙏"];
