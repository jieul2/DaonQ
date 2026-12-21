import type { BacklogItem, ProjectRoadmap, RoadmapItem } from "@/lib/roadmapTypes";
import { alertModal } from "@/lib/alert";
import { getDaonqStorage } from "@/lib/storage";
import { generateBacklogId } from "./types";

interface PromoteBacklogParams {
  promotingItem: BacklogItem;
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
  let roadmapData: ProjectRoadmap | null = null;
  if (typeof window !== "undefined") {
    const savedRoadmap = getDaonqStorage("daonq_roadmap_data");
    if (savedRoadmap) {
      try {
        roadmapData = JSON.parse(savedRoadmap);
      } catch {}
    }
  }

  if (!roadmapData) {
    roadmapData = {
      id: promotingItem.id,
      name: promotingItem.title,
      description: promotingItem.description || "프로젝트 로드맵 타임라인",
      startDate,
      endDate,
      createdAt: new Date().toISOString().slice(0, 10),
      isPublic: true,
      members: [
        {
          email: userEmail || "leader@daonq.com",
          name: userName || "프로젝트 리더",
          role: "admin",
        },
      ],
      items: [],
    };
  } else {
    roadmapData.id = promotingItem.id;
    roadmapData.name = promotingItem.title;
    if (promotingItem.description) {
      roadmapData.description = promotingItem.description;
    }
  }

  const newRoadmapItem: RoadmapItem = {
    id: generateBacklogId("item"),
    title: promotingItem.title,
    startDate,
    endDate,
    color,
    sourceBacklogId: promotingItem.id,
    assignee: promotingItem.assignee,
    comments: [
      {
        id: generateBacklogId("c"),
        authorName: userName || "시스템",
        authorEmail: userEmail || "system@daonq.com",
        content: `백로그 '${promotingItem.title}'에서 프로젝트 로드맵으로 승격 등록되었습니다.`,
        createdAt: new Date().toLocaleString("ko-KR", {
          month: "numeric",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
      },
    ],
  };

  roadmapData.items.push(newRoadmapItem);

  if (startDate < roadmapData.startDate) {
    roadmapData.startDate = startDate;
  }
  if (endDate > roadmapData.endDate) {
    roadmapData.endDate = endDate;
  }

  if (typeof window !== "undefined") {
    localStorage.setItem(`daonq_roadmap_data_${promotingItem.id}`, JSON.stringify(roadmapData));
    localStorage.setItem("daonq_roadmap_data", JSON.stringify(roadmapData));
    localStorage.setItem("daonq_selected_project_id", promotingItem.id);
  }

  if (userEmail) {
    try {
      fetch("/api/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...roadmapData, projectId: promotingItem.id }),
      });
    } catch {}
  }

  const updatedBacklogs = backlogs.map((b) =>
    b.id === promotingItem.id
      ? {
          ...b,
          status: "promoted" as const,
          promotedToProjectId: promotingItem.id,
          startDate,
          endDate,
          color,
        }
      : b
  );
  persistBacklogs(updatedBacklogs);

  onDone();

  const shouldMove = await alertModal.confirm(
    `'${promotingItem.title}' 항목이 프로젝트로 성공적으로 전환되었습니다!\n\n지금 바로 프로젝트 로드맵 타임라인을 확인하시겠습니까?`,
    "프로젝트 전환 완료"
  );
  if (shouldMove) {
    onNavigate(promotingItem.id);
  }
}
