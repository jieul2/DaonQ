export interface CanvasItemData {
  _id: string;
  type: "sticky" | "sticker" | "meeting_card" | "text";
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  content: string;
  authorName: string;
  stickers: string[];
  votes: number;
  meetingStatus?: "todo" | "in_progress" | "done";
}

export interface CanvasRoom {
  roomId: string;
  title: string;
  category: string;
  description: string;
  creatorName?: string;
  isOwner?: boolean;
  isShared?: boolean;
  collabRole?: "owner" | "editor" | "viewer";
  memberCount?: number;
  ownerName?: string;
}

export type RoomScopeFilter = "all" | "mine" | "shared";

export interface CanvasContextMenuData {
  type: "canvas" | "item";
  targetItem?: CanvasItemData;
}

export interface CanvasViewportState {
  panOffset: { x: number; y: number };
  zoomLevel: number;
}

export const COLOR_PRESETS = [
  {
    id: "yellow",
    name: "노랑",
    bg: "bg-amber-100 dark:bg-amber-950/80 border-amber-300 dark:border-amber-700/60 text-amber-950 dark:text-amber-100",
    chip: "bg-amber-300",
  },
  {
    id: "pink",
    name: "핑크",
    bg: "bg-pink-100 dark:bg-pink-950/80 border-pink-300 dark:border-pink-700/60 text-pink-950 dark:text-pink-100",
    chip: "bg-pink-300",
  },
  {
    id: "green",
    name: "그린",
    bg: "bg-emerald-100 dark:bg-emerald-950/80 border-emerald-300 dark:border-emerald-700/60 text-emerald-950 dark:text-emerald-100",
    chip: "bg-emerald-300",
  },
  {
    id: "blue",
    name: "블루",
    bg: "bg-sky-100 dark:bg-sky-950/80 border-sky-300 dark:border-sky-700/60 text-sky-950 dark:text-sky-100",
    chip: "bg-sky-300",
  },
  {
    id: "purple",
    name: "퍼플",
    bg: "bg-purple-100 dark:bg-purple-950/80 border-purple-300 dark:border-purple-700/60 text-purple-950 dark:text-purple-100",
    chip: "bg-purple-300",
  },
] as const;

export const SWATCH_HEX_MAP: Record<string, string> = {
  yellow: "#fcd34d",
  pink: "#f9a8d4",
  green: "#6ee7b7",
  blue: "#7dd3fc",
  purple: "#d8b4fe",
};

export const STICKER_PALETTE = ["💡", "🔥", "✅", "🚀", "❤️", "❓", "⭐", "🎉"] as const;

export const DEFAULT_CATEGORIES = [
  "전체",
  "브레인스토밍",
  "기획 회의",
  "디자인 리뷰",
  "시험대비",
  "코드 아키텍처",
  "자유 토론",
];

export const DEFAULT_TIMER_SECONDS = 15 * 60;

export function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}
