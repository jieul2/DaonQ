import mongoose, { Schema, Document } from "mongoose";

export interface IChatReaction {
  emoji: string;
  users: string[];
}

export interface IChatMessage extends Document {
  groupId: string; // "global" 또는 Group ObjectId
  channelName: string; // "일반", "공지사항", "질문답변", "자료공유"
  senderEmail: string;
  senderName: string;
  content: string;
  reactions: IChatReaction[];
  createdAt: Date;
  updatedAt: Date;
}

const ChatReactionSchema = new Schema(
  {
    emoji: { type: String, required: true },
    users: { type: [String], default: [] },
  },
  { _id: false }
);

const ChatMessageSchema: Schema = new Schema(
  {
    groupId: { type: String, required: true, default: "global", index: true },
    channelName: { type: String, required: true, default: "일반", index: true },
    senderEmail: { type: String, required: true, index: true },
    senderName: { type: String, default: "학습자" },
    content: { type: String, required: true, trim: true },
    reactions: { type: [ChatReactionSchema], default: [] },
  },
  {
    timestamps: true,
  }
);

ChatMessageSchema.index({ groupId: 1, channelName: 1, createdAt: 1 });

if (mongoose.models.ChatMessage && !mongoose.models.ChatMessage.schema.path("reactions")) {
  delete (mongoose.models as Record<string, unknown>).ChatMessage;
}

export default mongoose.models.ChatMessage ||
  mongoose.model<IChatMessage>("ChatMessage", ChatMessageSchema);
