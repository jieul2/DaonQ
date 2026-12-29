import type { BacklogItem } from "@/lib/roadmapTypes";
import type { BacklogColumnDef } from "../BacklogContextMenu";

export type BacklogViewMode = "list" | "kanban";

export const BACKLOG_COLUMNS: BacklogColumnDef[] = [
  { id: "idea", label: "아이디어", subLabel: "제안 · 메모" },
  { id: "review", label: "검토 중", subLabel: "범위 · 우선순위 검토" },
  { id: "approved", label: "진행 확정", subLabel: "전환 대기" },
  { id: "promoted", label: "로드맵", subLabel: "프로젝트 전환 완료" },
];

export const PROMOTE_COLORS = [
  "#2568c7",
  "#059669",
  "#d97706",
  "#7c3aed",
  "#e11d48",
  "#475569",
] as const;

export const STATUS_OPTIONS: ReadonlyArray<{ id: BacklogItem["status"]; label: string }> = [
  { id: "idea", label: "아이디어" },
  { id: "review", label: "검토 중" },
  { id: "approved", label: "진행 확정" },
  { id: "promoted", label: "로드맵" },
];

export const PRIORITY_OPTIONS: ReadonlyArray<{ id: BacklogItem["priority"]; label: string }> = [
  { id: "urgent", label: "긴급" },
  { id: "high", label: "높음" },
  { id: "medium", label: "보통" },
  { id: "low", label: "낮음" },
];

export interface BacklogWorkspace {
  ownerEmail: string;
  ownerName: string;
  targetTitle: string;
  role: "owner" | "editor" | "viewer";
  isOwn: boolean;
  memberCount: number;
}

export function generateBacklogId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

function getTodayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

export function normalizeBacklogItems(data: Record<string, unknown>[]): BacklogItem[] {
  const fallbackDate = getTodayStr();
  return data.map((item) => {
    let st: BacklogItem["status"] = "idea";
    if (item.status === "completed") st = "completed";
    else if (item.status === "progress" || item.status === "approved") st = "approved";
    else if (item.status === "promoted") st = "promoted";
    else if (item.status === "review") st = "review";

    let pr: BacklogItem["priority"] = "medium";
    if (item.priority === "urgent" || item.priority === "high" || item.priority === "low") {
      pr = item.priority as BacklogItem["priority"];
    }

    const idVal = String(item.id || item._id || generateBacklogId("backlog"));
    return {
      id: idVal,
      _id: item._id ? String(item._id) : undefined,
      title: String(item.title || "제목 없음"),
      description: String(item.description || ""),
      status: st,
      priority: pr,
      isPublic: item.isPublic !== undefined ? Boolean(item.isPublic) : false,
      authorEmail: item.authorEmail ? String(item.authorEmail) : undefined,
      sharedWithEmails: Array.isArray(item.sharedWithEmails)
        ? (item.sharedWithEmails as string[])
        : [],
      isCardShared: Boolean(item.isCardShared),
      tags: Array.isArray(item.tags) ? (item.tags as string[]) : [],
      assignee: item.assignee ? String(item.assignee) : "",
      promotedToProjectId: item.promotedToProjectId
        ? String(item.promotedToProjectId)
        : st === "promoted"
        ? idVal
        : undefined,
      startDate: item.startDate ? String(item.startDate) : undefined,
      endDate: item.endDate ? String(item.endDate) : undefined,
      color: item.color ? String(item.color) : undefined,
      completedAt: item.completedAt ? String(item.completedAt).slice(0, 10) : undefined,
      createdAt: item.createdAt ? String(item.createdAt).slice(0, 10) : fallbackDate,
    };
  });
}
