import { BacklogItem, ProjectRoadmap, RoadmapItem } from "@/lib/roadmapTypes";

export type RoadmapContextTarget =
  | { kind: "project"; project: BacklogItem }
  | { kind: "item"; item: RoadmapItem }
  | { kind: "board" };

export interface TimelineDay {
  dateStr: string;
  dayNum: number;
  dayOfWeek: string;
  isToday: boolean;
}

export interface WeekGroup {
  label: string;
  count: number;
}

export interface BarPosition {
  left: number;
  width: number;
  spanDays: number;
}

export const INITIAL_ROADMAP: ProjectRoadmap = {
  id: "proj-1",
  name: "프로젝트 로드맵",
  description: "프로젝트 진행 일정 및 타임라인 로드맵",
  startDate: "2026-10-15",
  endDate: "2026-11-04",
  createdAt: "2026-11-04",
  isPublic: true,
  members: [],
  items: [],
};

export const CONTEXT_BAR_COLORS = [
  { id: "#0284c7", label: "스카이 블루", color: "#0284c7" },
  { id: "#059669", label: "에메랄드", color: "#059669" },
  { id: "#7c3aed", label: "바이올렛", color: "#7c3aed" },
  { id: "#d97706", label: "앰버", color: "#d97706" },
  { id: "#e11d48", label: "로즈", color: "#e11d48" },
] as const;

export const MODAL_BAR_COLORS = [
  "#0284c7",
  "#0369a1",
  "#075985",
  "#059669",
  "#7c3aed",
  "#e11d48",
] as const;
