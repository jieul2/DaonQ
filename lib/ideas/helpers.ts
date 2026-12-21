import { getUserCollabGroups } from "@/lib/collaborationServer";

export type CollabRole = "owner" | "editor" | "viewer";

export interface DocShape {
  id?: string;
  _id?: { toString(): string } | string;
  title: string;
  description?: string;
  status?: string;
  priority?: string;
  authorEmail?: string;
  sharedWithEmails?: string[];
  tags?: string[];
  isPublic?: boolean;
  assignee?: string;
  promotedToProjectId?: string;
  startDate?: string;
  endDate?: string;
  color?: string;
  createdAt?: string | Date;
  completedAt?: string | Date;
}

export interface WorkspaceSummary {
  ownerEmail: string;
  ownerName: string;
  targetTitle: string;
  role: CollabRole;
  isOwn: boolean;
  memberCount: number;
}

export function normalizeEmailList(emails: unknown[]): string[] {
  return emails
    .map((e) => String(e).trim().toLowerCase())
    .filter(Boolean);
}

export function mapIdeaDoc(
  doc: DocShape,
  currentEmail: string,
  roleMap: Map<string, CollabRole>
) {
  const ownerEmail = doc.authorEmail || currentEmail;
  const normalizedCurrent = currentEmail.toLowerCase();
  const sharedList = Array.isArray(doc.sharedWithEmails)
    ? doc.sharedWithEmails
    : [];
  const isCardRecipient =
    ownerEmail.toLowerCase() !== normalizedCurrent &&
    sharedList.some((e) => e.toLowerCase() === normalizedCurrent);

  const resolvedRole: CollabRole = isCardRecipient
    ? "editor"
    : roleMap.get(ownerEmail) ||
      (ownerEmail.toLowerCase() === normalizedCurrent ? "owner" : "viewer");

  return {
    ...doc,
    id: doc.id || doc._id?.toString() || `idea-${Date.now()}`,
    _id: doc._id?.toString(),
    title: doc.title,
    description: doc.description || "",
    status: doc.status || "idea",
    priority: doc.priority || "medium",
    authorEmail: ownerEmail,
    sharedWithEmails: sharedList,
    isShared:
      ownerEmail.toLowerCase() !== normalizedCurrent || sharedList.length > 0,
    isCardShared: isCardRecipient,
    collabRole: resolvedRole,
    tags: Array.isArray(doc.tags) ? doc.tags : [],
    isPublic: doc.isPublic !== undefined ? doc.isPublic : false,
    assignee: doc.assignee || "",
    promotedToProjectId: doc.promotedToProjectId || "",
    startDate: doc.startDate || "",
    endDate: doc.endDate || "",
    color: doc.color || "#0284c7",
    completedAt: doc.completedAt
      ? new Date(doc.completedAt).toISOString().slice(0, 10)
      : undefined,
    createdAt: doc.createdAt
      ? new Date(doc.createdAt).toISOString().slice(0, 10)
      : new Date().toISOString().slice(0, 10),
  };
}

export async function buildBacklogWorkspaces(
  userEmail: string,
  userName?: string | null
): Promise<{
  roleMap: Map<string, CollabRole>;
  workspaces: WorkspaceSummary[];
}> {
  const groups = await getUserCollabGroups("backlog", userEmail);
  const roleMap = new Map<string, CollabRole>();
  roleMap.set(userEmail, "owner");

  const workspaces: WorkspaceSummary[] = [
    {
      ownerEmail: userEmail,
      ownerName: userName || userEmail.split("@")[0],
      targetTitle: "내 기능 백로그",
      role: "owner",
      isOwn: true,
      memberCount:
        (groups.find((g) => g.ownerEmail === userEmail)?.members?.length || 0) +
        1,
    },
  ];

  for (const g of groups) {
    if (g.ownerEmail !== userEmail) {
      const m = g.members?.find((item) => item.email === userEmail);
      const role: CollabRole = m?.role || "viewer";
      roleMap.set(g.ownerEmail, role);
      workspaces.push({
        ownerEmail: g.ownerEmail,
        ownerName: g.ownerName,
        targetTitle: g.targetTitle || `${g.ownerName}님의 기능 백로그`,
        role,
        isOwn: false,
        memberCount: (g.members?.length || 0) + 1,
      });
    }
  }

  return { roleMap, workspaces };
}
