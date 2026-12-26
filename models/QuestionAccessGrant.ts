import mongoose from "mongoose";

export interface IQuestionAccessPair {
  subject: string;
  examType: string;
}

const AccessPairSchema = new mongoose.Schema<IQuestionAccessPair>(
  {
    subject: { type: String, required: true, trim: true },
    examType: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const QuestionAccessGrantSchema = new mongoose.Schema(
  {
    userEmail: { type: String, required: true, unique: true, lowercase: true, trim: true },
    userName: { type: String, default: "" },
    grantAll: { type: Boolean, default: false },
    grants: { type: [AccessPairSchema], default: [] },
    note: { type: String, default: "" },
    updatedBy: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.models.QuestionAccessGrant ||
  mongoose.model("QuestionAccessGrant", QuestionAccessGrantSchema);
