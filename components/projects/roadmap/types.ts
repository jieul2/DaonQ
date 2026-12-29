import { BacklogItem, RoadmapItem } from "@/lib/roadmapTypes";

export type RoadmapContextTarget =
  | { kind: "project"; project: BacklogItem }
  | { kind: "item"; item: RoadmapItem }
  | { kind: "board" };

export type RoadmapViewMode = "gantt" | "list";

export interface RoadmapSummaryMeta {
  itemCount: number;
  startDate?: string;
  endDate?: string;
  collabRole?: "owner" | "editor" | "viewer";
  isShared?: boolean;
  isOwner?: boolean;
  ownerName?: string;
  memberCount?: number;
}

export interface TimelineDay {
  dateStr: string;
  dayNum: number;
  dayOfWeek: string;
  isWeekend: boolean;
  isToday: boolean;
  month: number;
  year: number;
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

export const BAR_COLOR_OPTIONS = [
  { id: "#2568c7", label: "블루", color: "#2568c7" },
  { id: "#059669", label: "그린", color: "#059669" },
  { id: "#d97706", label: "앰버", color: "#d97706" },
  { id: "#7c3aed", label: "바이올렛", color: "#7c3aed" },
  { id: "#e11d48", label: "로즈", color: "#e11d48" },
  { id: "#475569", label: "슬레이트", color: "#475569" },
] as const;

export const DEFAULT_BAR_COLOR = "#2568c7";
