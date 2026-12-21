import type { BacklogItem } from "@/lib/roadmapTypes";
import type { BacklogColumnDef } from "../BacklogContextMenu";

export const BACKLOG_COLUMNS: BacklogColumnDef[] = [
  { id: "idea", label: "아이디어", subLabel: "새로운 제안 및 아이디어" },
  { id: "review", label: "검토 중", subLabel: "타당성 및 기술 스펙 검토" },
  { id: "approved", label: "진행 확정", subLabel: "프로젝트 로드맵 등록 대기" },
  { id: "promoted", label: "프로젝트 전환 완료", subLabel: "로드맵 기간 등록 완료" },
];

export const PROMOTE_COLORS = [
  "#0284c7",
  "#0369a1",
  "#075985",
  "#059669",
  "#475569",
] as const;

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

export function normalizeBacklogItems(data: Record<string, unknown>[]): BacklogItem[] {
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

    const idVal = String(item.id || item._id || `backlog-${Date.now()}`);
    return {
      id: idVal,
      _id: item._id ? String(item._id) : undefined,
      title: String(item.title || "무제"),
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
      completedAt: item.completedAt ? String(item.completedAt) : undefined,
      createdAt: item.createdAt ? String(item.createdAt).slice(0, 10) : "2026-11-04",
    };
  });
}
