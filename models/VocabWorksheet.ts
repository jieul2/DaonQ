import mongoose, { Document, Schema } from "mongoose";

export type VocabWorksheetMode = "en_to_ko" | "ko_to_en" | "mixed";

export interface IVocabWorksheetItem {
  index: number; // 1-based printed number
  entryId: string;
  term: string;
  meaning: string;
  promptSide: "term" | "meaning"; // 보여줄 쪽 (반대쪽이 빈칸)
  userAnswer?: string;
  ocrText?: string;
  isCorrect?: boolean | null;
}

export interface IVocabWorksheet extends Document {
  sheetCode: string;
  userEmail: string;
  setId: string;
  setTitle: string;
  mode: VocabWorksheetMode;
  items: IVocabWorksheetItem[];
  score?: {
    correct: number;
    total: number;
    accuracy: number;
  } | null;
  gradedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const VocabWorksheetItemSchema = new Schema<IVocabWorksheetItem>(
  {
    index: { type: Number, required: true },
    entryId: { type: String, default: "" },
    term: { type: String, required: true },
    meaning: { type: String, required: true },
    promptSide: { type: String, enum: ["term", "meaning"], required: true },
    userAnswer: { type: String, default: "" },
    ocrText: { type: String, default: "" },
    isCorrect: { type: Boolean, default: null },
  },
  { _id: false }
);

const VocabWorksheetSchema = new Schema<IVocabWorksheet>(
  {
    sheetCode: { type: String, required: true, unique: true, index: true },
    userEmail: { type: String, required: true, index: true },
    setId: { type: String, required: true, index: true },
    setTitle: { type: String, required: true },
    mode: { type: String, enum: ["en_to_ko", "ko_to_en", "mixed"], default: "mixed" },
    items: { type: [VocabWorksheetItemSchema], default: [] },
    score: {
      type: {
        correct: { type: Number, required: true },
        total: { type: Number, required: true },
        accuracy: { type: Number, required: true },
      },
      default: null,
      _id: false,
    },
    gradedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

VocabWorksheetSchema.index({ userEmail: 1, updatedAt: -1 });

export default mongoose.models.VocabWorksheet ||
  mongoose.model<IVocabWorksheet>("VocabWorksheet", VocabWorksheetSchema);
