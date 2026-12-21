import mongoose, { Document, Schema } from "mongoose";

export interface IVocabEntry {
  _id?: mongoose.Types.ObjectId;
  term: string;
  meaning: string;
  example?: string;
  note?: string;
}

export interface IVocabSet extends Document {
  title: string;
  description: string;
  category: string;
  scope: "global" | "personal";
  ownerEmail: string;
  isPublished: boolean;
  entries: IVocabEntry[];
  createdAt: Date;
  updatedAt: Date;
}

const VocabEntrySchema = new Schema<IVocabEntry>(
  {
    term: { type: String, required: true, trim: true },
    meaning: { type: String, required: true, trim: true },
    example: { type: String, default: "" },
    note: { type: String, default: "" },
  },
  { _id: true }
);

const VocabSetSchema = new Schema<IVocabSet>(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    category: { type: String, default: "단어/숙어" },
    scope: { type: String, enum: ["global", "personal"], default: "personal", index: true },
    ownerEmail: { type: String, required: true, index: true },
    isPublished: { type: Boolean, default: true },
    entries: { type: [VocabEntrySchema], default: [] },
  },
  { timestamps: true }
);

VocabSetSchema.index({ scope: 1, isPublished: 1, updatedAt: -1 });
VocabSetSchema.index({ ownerEmail: 1, updatedAt: -1 });

export default mongoose.models.VocabSet ||
  mongoose.model<IVocabSet>("VocabSet", VocabSetSchema);
