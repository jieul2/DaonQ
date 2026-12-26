import dbConnect from "@/lib/mongodb";
import Group from "@/models/Group";
import SharedResource, {
  type SharedPermission,
  type SharedResourceType,
} from "@/models/SharedResource";

export function normalizeEmail(email?: string | null): string {
  return (email || "").trim().toLowerCase();
}

export function buildQuestionPackKey(
  ownerEmail: string,
  subject: string,
  examType: string
): string {
  return `${normalizeEmail(ownerEmail)}::${subject.trim()}::${examType.trim()}`;
}

export async function getUserGroupIds(userEmail: string): Promise<string[]> {
  const email = normalizeEmail(userEmail);
  if (!email) return [];
  await dbConnect();
  const groups = (await Group.find({
    $or: [{ ownerEmail: email }, { "members.email": email }],
  })
    .select("_id")
    .lean()) as Array<{ _id: { toString(): string } }>;
  return groups.map((g) => g._id.toString());
}

export interface EffectiveResourceAccess {
  canRead: boolean;
  canEdit: boolean;
  permission: SharedPermission | null;
}

export async function getSharedAccess(
  resourceType: SharedResourceType,
  resourceKey: string,
  userEmail: string
): Promise<EffectiveResourceAccess> {
  const email = normalizeEmail(userEmail);
  if (!email || !resourceKey) {
    return { canRead: false, canEdit: false, permission: null };
  }
  await dbConnect();
  const groupIds = await getUserGroupIds(email);

  const orConditions: Array<Record<string, unknown>> = [
    { targetType: "user", targetEmail: email },
  ];
  if (groupIds.length > 0) {
    orConditions.push({ targetType: "group", targetGroupId: { $in: groupIds } });
  }

  const shares = (await SharedResource.find({
    resourceType,
    resourceKey,
    $or: orConditions,
  })
    .select("permission")
    .lean()) as Array<{ permission: SharedPermission }>;

  if (shares.length === 0) {
    return { canRead: false, canEdit: false, permission: null };
  }

  const canEdit = shares.some((s) => s.permission === "editor");
  return {
    canRead: true,
    canEdit,
    permission: canEdit ? "editor" : "viewer",
  };
}

export async function listSharedWithUser(
  resourceType: SharedResourceType,
  userEmail: string
) {
  const email = normalizeEmail(userEmail);
  if (!email) return [];
  await dbConnect();
  const groupIds = await getUserGroupIds(email);

  const orConditions: Array<Record<string, unknown>> = [
    { targetType: "user", targetEmail: email },
  ];
  if (groupIds.length > 0) {
    orConditions.push({ targetType: "group", targetGroupId: { $in: groupIds } });
  }

  return SharedResource.find({
    resourceType,
    ownerEmail: { $ne: email },
    $or: orConditions,
  })
    .sort({ createdAt: -1 })
    .lean();
}
