import type { BacklogItem, ProjectRoadmap, RoadmapItem } from "@/lib/roadmapTypes";
import { alertModal } from "@/lib/alert";
import { toast } from "@/lib/toast";
import { generateBacklogId } from "./types";

interface PromoteBacklogParams {
  promotingItem: BacklogItem;
  itemTitle?: string;
  startDate: string;
  endDate: string;
  color: string;
  backlogs: BacklogItem[];
  userEmail: string;
  userName: string;
  persistBacklogs: (items: BacklogItem[], immediate?: boolean) => void;
  onDone: () => void;
  onNavigate: (projectId: string) => void;
}

export async function promoteBacklogToRoadmap({
  promotingItem,
  itemTitle,
  startDate,
  endDate,
  color,
  backlogs,
  userEmail,
  userName,
  persistBacklogs,
  onDone,
  onNavigate,
}: PromoteBacklogParams): Promise<void> {
  const projectId = promotingItem.id;
  const milestoneTitle = (itemTitle || promotingItem.title).trim() || promotingItem.title;
  const todayStr = new Date().toISOString().slice(0, 10);

  // 이전 프로젝트의 localStorage 잔상을 절대 읽거나 복사하지 않고, 해당 프로젝트 전용 로드맵만 새로 생성
  const initialItem: RoadmapItem = {
    id: generateBacklogId("item"),
    title: milestoneTitle,
    startDate,
    endDate,
    color,
    sourceBacklogId: projectId,
    assignee: promotingItem.assignee || undefined,
    comments: [],
  };

  const roadmapData: ProjectRoadmap = {
    id: projectId,
    name: promotingItem.title,
    description: promotingItem.description || "",
    startDate,
    endDate,
    createdAt: todayStr,
    isPublic: false,
    members: userEmail
      ? [
          {
            email: userEmail,
            name: userName || userEmail.split("@")[0],
            role: "admin",
          },
        ]
      : [],
    items: [initialItem],
  };

  if (typeof window !== "undefined") {
    // 레거시 전역 키 정리 (재발 방지)
    localStorage.removeItem("daonq_roadmap_data");
    localStorage.removeItem("daonq_selected_project_id");
  }

  if (userEmail) {
    try {
      const rmRes = await fetch("/api/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...roadmapData, projectId }),
      });
      if (!rmRes.ok) {
        const err = await rmRes.json().catch(() => null);
        toast.error(err?.error || "로드맵 생성에 실패했습니다.");
        return;
      }
    } catch {
      toast.error("로드맵 저장 중 네트워크 오류가 발생했습니다.");
      return;
    }
  }

  const updatedBacklogs = backlogs.map((b) =>
    b.id === projectId
      ? {
          ...b,
          status: "promoted" as const,
          promotedToProjectId: projectId,
          startDate,
          endDate,
          color,
        }
      : b
  );
  persistBacklogs(updatedBacklogs, true);

  onDone();

  const shouldMove = await alertModal.confirm(
    `'${promotingItem.title}' 항목을 프로젝트로 전환했습니다.\n지금 바로 로드맵 화면으로 이동하시겠습니까?`,
    "프로젝트 전환 완료"
  );
  if (shouldMove) {
    onNavigate(projectId);
  }
}
