import type React from "react";
import {
  BookOpen,
  Calendar,
  Folder,
  MessageSquareText,
  StickyNote,
} from "lucide-react";
import type { CategoryType } from "@/models/Category";

export interface CategoryData {
  _id: string;
  type: CategoryType;
  name: string;
  slug: string;
  description?: string;
  color?: string;
  order: number;
  isActive: boolean;
  isDefault?: boolean;
  createdAt: string;
}

export interface CategoryTabItem {
  type: CategoryType;
  label: string;
  icon: React.ComponentType<{ className?: string; size?: number }>;
}

export interface PresetColorOption {
  id: string;
  label: string;
  bg: string;
}

export const CATEGORY_TABS: CategoryTabItem[] = [
  { type: "board", label: "커뮤니티 광장", icon: MessageSquareText },
  { type: "blog", label: "인사이트 블로그", icon: BookOpen },
  { type: "canvas", label: "아이디어 캔버스", icon: StickyNote },
  { type: "calendar", label: "캘린더 일정", icon: Calendar },
  { type: "note", label: "지식노트", icon: Folder },
];

export const PRESET_COLORS: PresetColorOption[] = [
  {
    id: "primary",
    label: "기본 파랑",
    bg: "bg-primary/15 text-primary border-primary/30",
  },
  {
    id: "emerald",
    label: "에메랄드 초록",
    bg: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  },
  {
    id: "amber",
    label: "앰버 주황",
    bg: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
  },
  {
    id: "rose",
    label: "로즈 빨강",
    bg: "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30",
  },
  {
    id: "violet",
    label: "바이올렛 보라",
    bg: "bg-violet-500/15 text-violet-600 dark:text-violet-400 border-violet-500/30",
  },
  {
    id: "sky",
    label: "스카이 하늘",
    bg: "bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30",
  },
  {
    id: "slate",
    label: "슬레이트 그레이",
    bg: "bg-slate-500/15 text-slate-600 dark:text-slate-400 border-slate-500/30",
  },
];

export function getCategoryColorClass(colorId?: string): string {
  const found = PRESET_COLORS.find((preset) => preset.id === colorId);
  return found ? found.bg : PRESET_COLORS[0].bg;
}
