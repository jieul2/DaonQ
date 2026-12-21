export type MindmapColorKey =
  | "primary"
  | "emerald"
  | "amber"
  | "rose"
  | "violet"
  | "slate";

export interface MindmapNode {
  id: string;
  label: string;
  x: number;
  y: number;
  parentId?: string | null;
  color?: string;
  fontSize?: number;
  isRoot?: boolean;
}

export interface MindmapItem {
  id: string;
  _id?: string;
  title: string;
  nodeCount: number;
  lastEdited: string;
  rootNode: string;
  branches: string[];
  nodes?: MindmapNode[];
}

export interface MindmapColorStyle {
  bg: string;
  border: string;
  text: string;
  fill: string;
  label: string;
}

export interface PanOffset {
  x: number;
  y: number;
}

export interface ContextMenuState {
  visible: boolean;
  x: number;
  y: number;
  targetNodeId: string | null;
}

export const COLOR_KEYS: readonly MindmapColorKey[] = [
  "primary",
  "emerald",
  "amber",
  "rose",
  "violet",
  "slate",
];

export const COLOR_MAP: Record<string, MindmapColorStyle> = {
  primary: {
    bg: "bg-primary/10 dark:bg-primary/20",
    border: "border-primary",
    text: "text-primary",
    fill: "#6366f1",
    label: "인디고",
  },
  emerald: {
    bg: "bg-emerald-500/10 dark:bg-emerald-500/20",
    border: "border-emerald-500",
    text: "text-emerald-600 dark:text-emerald-400",
    fill: "#10b981",
    label: "에메랄드",
  },
  amber: {
    bg: "bg-amber-500/10 dark:bg-amber-500/20",
    border: "border-amber-500",
    text: "text-amber-600 dark:text-amber-400",
    fill: "#f59e0b",
    label: "앰버",
  },
  rose: {
    bg: "bg-rose-500/10 dark:bg-rose-500/20",
    border: "border-rose-500",
    text: "text-rose-600 dark:text-rose-400",
    fill: "#f43f5e",
    label: "로즈",
  },
  violet: {
    bg: "bg-violet-500/10 dark:bg-violet-500/20",
    border: "border-violet-500",
    text: "text-violet-600 dark:text-violet-400",
    fill: "#8b5cf6",
    label: "바이올렛",
  },
  slate: {
    bg: "bg-surface-container-high",
    border: "border-outline",
    text: "text-on-surface",
    fill: "#64748b",
    label: "슬레이트",
  },
};

export const DEFAULT_STARTER_NODES: MindmapNode[] = [
  { id: "root-1", label: "2026 핵심 목표", x: 450, y: 300, isRoot: true, color: "primary" },
  { id: "child-1", label: "기술 역량 강화", x: 220, y: 180, parentId: "root-1", color: "emerald" },
  { id: "child-2", label: "건강 & 러닝 루틴", x: 680, y: 180, parentId: "root-1", color: "amber" },
  { id: "child-3", label: "정보처리기사 자격증", x: 220, y: 420, parentId: "root-1", color: "violet" },
  { id: "child-4", label: "DaonQ 프로젝트 완성", x: 680, y: 420, parentId: "root-1", color: "rose" },
];
