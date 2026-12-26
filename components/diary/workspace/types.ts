import type { LucideIcon } from "lucide-react";

export type DiaryTab = "diary" | "notes";

export interface DiaryItemType {
  _id?: string;
  title: string;
  content: string;
  images?: string[];
}

export interface DiaryType {
  _id: string;
  title?: string;
  content?: string;
  weather?: string;
  items?: DiaryItemType[];
  createdAt: string;
}

export interface NoteItem {
  _id: string;
  userEmail?: string;
  folder: string;
  title: string;
  content: string;
  tags?: string[];
  sourceDiaryId?: string;
  accessRole?: "owner" | "editor" | "viewer";
  isSharedWithMe?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface WeatherOption {
  id: string;
  label: string;
  icon: LucideIcon;
}

export type DiaryContextMenuTarget =
  | { kind: "diary"; diary: DiaryType; expanded: boolean }
  | { kind: "note"; note: NoteItem };
