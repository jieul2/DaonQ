import mongoose from "mongoose";

const GrantedPairSchema = new mongoose.Schema(
  {
    subject: { type: String, required: true, trim: true },
    examType: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const RequestHistoryEntrySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ["approved", "modified", "rejected", "revoked"],
      required: true,
    },
    grantAll: { type: Boolean, default: false },
    grantedPairs: { type: [GrantedPairSchema], default: [] },
    adminNote: { type: String, default: "", trim: true },
    updatedBy: { type: String, default: "" },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const QuestionAccessRequestSchema = new mongoose.Schema(
  {
    userEmail: { type: String, required: true, lowercase: true, trim: true, index: true },
    userName: { type: String, default: "" },
    requestedMessage: { type: String, default: "", trim: true },
    status: {
      type: String,
      enum: ["pending", "approved", "modified", "rejected", "revoked"],
      default: "pending",
      index: true,
    },
    grantedPairs: { type: [GrantedPairSchema], default: [] },
    grantAll: { type: Boolean, default: false },
    adminNote: { type: String, default: "", trim: true },
    reviewedBy: { type: String, default: "" },
    reviewedAt: { type: Date },
    history: { type: [RequestHistoryEntrySchema], default: [] },
  },
  { timestamps: true }
);

// dev/HMR 환경에서 이전 enum 스키마 캐시가 남는 현상 방지
if (
  mongoose.models.QuestionAccessRequest &&
  !mongoose.models.QuestionAccessRequest.schema.path("history")
) {
  delete (mongoose.models as Record<string, unknown>).QuestionAccessRequest;
}

export default mongoose.models.QuestionAccessRequest ||
  mongoose.model("QuestionAccessRequest", QuestionAccessRequestSchema);
