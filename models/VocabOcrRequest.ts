import mongoose, { Document, Schema } from "mongoose";

export interface IVocabOcrCell {
  index: number;
  answerSide: "term" | "meaning";
  imageDataUrl: string;
}

export interface IVocabOcrRequest extends Document {
  userEmail: string;
  userName: string;
  setId: string;
  setTitle: string;
  worksheetId?: string | null;
  sheetCode?: string | null;
  mode: "cells" | "sheet";
  cells: IVocabOcrCell[];
  fileDataUrl?: string | null;
  mimeType?: string | null;
  fileName?: string | null;
  expectedCount?: number;
  status: "pending" | "approved" | "rejected";
  rejectReason?: string;
  reviewedBy?: string | null;
  reviewedAt?: Date | null;
  ocrResult?: {
    provider?: string;
    detectedSheetCode?: string | null;
    answers?: Record<string, string>;
    correct?: number;
    total?: number;
    accuracy?: number;
  } | null;
  createdAt: Date;
  updatedAt: Date;
}

const VocabOcrCellSchema = new Schema<IVocabOcrCell>(
  {
    index: { type: Number, required: true },
    answerSide: { type: String, enum: ["term", "meaning"], required: true },
    imageDataUrl: { type: String, required: true },
  },
  { _id: false }
);

const VocabOcrRequestSchema = new Schema<IVocabOcrRequest>(
  {
    userEmail: { type: String, required: true, index: true },
    userName: { type: String, default: "학습자" },
    setId: { type: String, required: true, index: true },
    setTitle: { type: String, required: true },
    worksheetId: { type: String, default: null },
    sheetCode: { type: String, default: null },
    mode: { type: String, enum: ["cells", "sheet"], required: true },
    cells: { type: [VocabOcrCellSchema], default: [] },
    fileDataUrl: { type: String, default: null },
    mimeType: { type: String, default: null },
    fileName: { type: String, default: null },
    expectedCount: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      index: true,
    },
    rejectReason: { type: String, default: "" },
    reviewedBy: { type: String, default: null },
    reviewedAt: { type: Date, default: null },
    ocrResult: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

VocabOcrRequestSchema.index({ status: 1, createdAt: -1 });
VocabOcrRequestSchema.index({ userEmail: 1, createdAt: -1 });

export default mongoose.models.VocabOcrRequest ||
  mongoose.model<IVocabOcrRequest>("VocabOcrRequest", VocabOcrRequestSchema);
