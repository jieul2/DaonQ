import type React from "react";

export type CollectionCategory = "study" | "workspace" | "community" | "system" | "other";

export type CollectionCategoryFilter = "all" | Exclude<CollectionCategory, "other">;

export type ViewMode = "table" | "card";

export type DatabaseDocument = Record<string, unknown>;

export interface CollectionMetadata {
  name: string;
  label: string;
  description: string;
  category: CollectionCategory;
  icon: React.ComponentType<{ className?: string; size?: number }>;
  defaultTemplate?: Record<string, unknown>;
}

export interface CollectionSummary {
  name: string;
  count: number;
  type: string;
}

export interface EditDocModalState {
  isOpen: boolean;
  mode: "create" | "edit";
  docId?: string;
  jsonString: string;
  jsonError: string | null;
}

export interface DeleteTargetDocState {
  isOpen: boolean;
  docId: string;
  summary: string;
}

export const CATEGORY_NAMES: Record<"all" | CollectionCategory, string> = {
  all: "전체 컬렉션",
  study: "학습 & 기출",
  workspace: "워크스페이스",
  community: "커뮤니티 & 라이프",
  system: "시스템 & 운영",
  other: "기타 컬렉션",
};

export const CATEGORY_FILTER_TABS: ReadonlyArray<{
  id: CollectionCategoryFilter;
  label: string;
}> = [
  { id: "all", label: "전체" },
  { id: "study", label: "학습" },
  { id: "workspace", label: "워크스페이스" },
  { id: "community", label: "커뮤니티" },
  { id: "system", label: "시스템" },
];
