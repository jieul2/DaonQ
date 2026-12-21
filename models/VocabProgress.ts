import mongoose, { Document, Schema } from "mongoose";

export interface IVocabProgressEntry {
  entryKey: string;
  mastered: boolean;
  recentResults: boolean[]; // 최근 최대 5회 (true: 정답, false: 오답)
  updatedAt: Date;
}

export interface IVocabProgress extends Document {
  userEmail: string;
  setId: string;
  items: IVocabProgressEntry[];
  createdAt: Date;
  updatedAt: Date;
}

const VocabProgressEntrySchema = new Schema<IVocabProgressEntry>(
  {
    entryKey: { type: String, required: true },
    mastered: { type: Boolean, default: false },
    recentResults: { type: [Boolean], default: [] },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const VocabProgressSchema = new Schema<IVocabProgress>(
  {
    userEmail: { type: String, required: true, index: true },
    setId: { type: String, required: true, index: true },
    items: { type: [VocabProgressEntrySchema], default: [] },
  },
  { timestamps: true }
);

VocabProgressSchema.index({ userEmail: 1, setId: 1 }, { unique: true });

export default mongoose.models.VocabProgress ||
  mongoose.model<IVocabProgress>("VocabProgress", VocabProgressSchema);
