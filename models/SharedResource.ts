import mongoose, { Schema, Document, Model } from "mongoose";

export type SharedResourceType =
  | "question_pack"
  | "vocab"
  | "markdown"
  | "note"
  | "mindmap"
  | "canvas"
  | "erd"
  | "drawing";

export type SharedTargetType = "user" | "group";
export type SharedPermission = "viewer" | "editor";

export interface ISharedResourceMeta {
  subject?: string;
  examType?: string;
  ownerEmail?: string;
  link?: string;
}

export interface ISharedResource extends Document {
  resourceType: SharedResourceType;
  resourceKey: string;
  resourceTitle: string;
  ownerEmail: string;
  ownerName: string;
  targetType: SharedTargetType;
  targetEmail?: string;
  targetGroupId?: string;
  targetGroupName?: string;
  permission: SharedPermission;
  meta?: ISharedResourceMeta;
  createdAt: Date;
  updatedAt: Date;
}

const SharedResourceSchema = new Schema<ISharedResource>(
  {
    resourceType: {
      type: String,
      enum: ["question_pack", "vocab", "markdown", "note", "mindmap", "canvas", "erd", "drawing"],
      required: true,
      index: true,
    },
    resourceKey: { type: String, required: true, trim: true, index: true },
    resourceTitle: { type: String, required: true, trim: true },
    ownerEmail: { type: String, required: true, lowercase: true, trim: true, index: true },
    ownerName: { type: String, default: "" },
    targetType: {
      type: String,
      enum: ["user", "group"],
      required: true,
      index: true,
    },
    targetEmail: { type: String, lowercase: true, trim: true, index: true },
    targetGroupId: { type: String, trim: true, index: true },
    targetGroupName: { type: String, default: "" },
    permission: {
      type: String,
      enum: ["viewer", "editor"],
      default: "viewer",
    },
    meta: {
      subject: { type: String },
      examType: { type: String },
      ownerEmail: { type: String },
      link: { type: String },
    },
  },
  { timestamps: true }
);

SharedResourceSchema.index(
  { resourceType: 1, resourceKey: 1, targetType: 1, targetEmail: 1, targetGroupId: 1 },
  { unique: true }
);

const existingSharedResource = mongoose.models.SharedResource as
  | (Model<ISharedResource> & { schema: Schema })
  | undefined;
if (existingSharedResource) {
  const vals =
    (existingSharedResource.schema.path("resourceType") as unknown as { enumValues?: string[] })
      ?.enumValues || [];
  if (!vals.includes("note")) {
    delete (mongoose.models as Record<string, unknown>).SharedResource;
  }
}

const SharedResource: Model<ISharedResource> =
  mongoose.models.SharedResource ||
  mongoose.model<ISharedResource>("SharedResource", SharedResourceSchema);

export default SharedResource;
