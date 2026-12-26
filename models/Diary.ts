import mongoose, { Schema, Document } from "mongoose";

export interface IDiaryItem {
  title: string;
  content: string;
  images: string[];
}

export interface IDiary extends Document {
  userEmail: string;
  weather: string;
  items: IDiaryItem[];
  createdAt: Date;
}

const DiaryItemSchema: Schema = new Schema({
  title: { type: String, required: true },
  content: { type: String, required: true },
  images: { type: [String], default: [] },
});

const DiarySchema: Schema = new Schema({
  userEmail: { type: String, required: true, index: true },
  weather: { type: String, default: "sunny" },
  items: [DiaryItemSchema],
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.models.Diary || mongoose.model<IDiary>("Diary", DiarySchema);
