import mongoose, { Document, Schema } from "mongoose";

export interface IMarkdownDoc extends Document {
  userEmail: string;
  title: string;
  content: string;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

const MarkdownDocSchema = new Schema<IMarkdownDoc>(
  {
    userEmail: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true, default: "제목 없는 문서" },
    content: { type: String, default: "" },
    tags: { type: [String], default: [] },
  },
  { timestamps: true }
);

MarkdownDocSchema.index({ userEmail: 1, updatedAt: -1 });

export default mongoose.models.MarkdownDoc ||
  mongoose.model<IMarkdownDoc>("MarkdownDoc", MarkdownDocSchema);
