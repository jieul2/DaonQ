"use client";

import React from "react";
import {
  Calendar as CalendarIcon,
  Plus,
  MessageSquare,
  Trash2,
  FolderGit2,
  CheckCheck,
  Edit3,
  Copy,
} from "lucide-react";
import { BacklogItem, ProjectRoadmap, RoadmapItem } from "@/lib/roadmapTypes";
import { toast } from "@/lib/toast";
import { type ContextMenuHeader, type ContextMenuSection } from "@/components/common/ContextMenu";
import { useContextMenu } from "@/lib/hooks/useContextMenu";
import { CONTEXT_BAR_COLORS, RoadmapContextTarget } from "./types";
import { generateId } from "./timelineUtils";

interface UseRoadmapContextMenuOptions {
  roadmap: ProjectRoadmap;
  onOpenProject: (projectId: string) => void;
  onCompleteProject: (proj: BacklogItem) => void;
  onPersistRoadmap: (updated: ProjectRoadmap) => Promise<void>;
  onOpenComments: (itemId: string) => void;
  onOpenEditItem: (item: RoadmapItem) => void;
  onDeleteItem: (itemId: string) => void;
  onOpenCreateItem: () => void;
  onOpenDateModal: () => void;
}

export function useRoadmapContextMenu({
  roadmap,
  onOpenProject,
  onCompleteProject,
  onPersistRoadmap,
  onOpenComments,
  onOpenEditItem,
  onDeleteItem,
  onOpenCreateItem,
  onOpenDateModal,
}: UseRoadmapContextMenuOptions) {
  const {
    menuState: roadmapMenuState,
    openContextMenu,
    closeContextMenu,
  } = useContextMenu<RoadmapContextTarget>();

  const getContextMenuView = (): {
    header?: ContextMenuHeader;
    sections: ContextMenuSection[];
  } => {
    if (!roadmapMenuState) return { sections: [] };
    const target = roadmapMenuState.data;

    if (target.kind === "project") {
      const proj = target.project;
      return {
        header: {
          title: proj.title,
          subtitle: proj.description || undefined,
          badge: proj.status === "promoted" ? "로드맵 진행" : "확정",
          metaChips: [
            {
              label: "기간",
              value: `${proj.startDate || "2026-10-15"} ~ ${proj.endDate || "2026-11-04"}`,
            },
          ],
        },
        sections: [
          {
            id: "proj-actions",
            items: [
              {
                id: "open-proj-milestones",
                label: "마일스톤 로드맵 열기",
                icon: <FolderGit2 size={14} className="text-primary" />,
                variant: "primary",
                onClick: () => onOpenProject(proj.id),
              },
              ...(proj.status !== "completed"
                ? [
                    {
                      id: "complete-proj",
                      label: "프로젝트 완료 처리",
                      icon: <CheckCheck size={14} className="text-emerald-500" />,
                      onClick: () => onCompleteProject(proj),
                    },
                  ]
                : []),
            ],
          },
        ],
      };
    }

    if (target.kind === "item") {
      const item = target.item;
      return {
        header: {
          title: item.title,
          dotColor: item.color || "#0ea5e9",
          badge: `댓글 ${item.comments?.length || 0}`,
          metaChips: [
            { label: "기간", value: `${item.startDate} ~ ${item.endDate}` },
            ...(item.assignee ? [{ label: "담당", value: item.assignee }] : []),
          ],
        },
        sections: [
          {
            id: "roadmap-bar-color",
            items: [
              {
                type: "swatches",
                id: "bar-color",
                label: "간트 바 색상 변경",
                activeId: item.color || "#0284c7",
                options: CONTEXT_BAR_COLORS.map((c) => ({
                  id: c.id,
                  label: c.label,
                  color: c.color,
                  onSelect: () => {
                    const updatedItems = roadmap.items.map((it) =>
                      it.id === item.id ? { ...it, color: c.color } : it
                    );
                    onPersistRoadmap({ ...roadmap, items: updatedItems });
                    toast.success(`간트 바 색상을 '${c.label}'(으)로 변경했습니다.`);
                  },
                })),
              },
            ],
          },
          {
            id: "roadmap-item-actions",
            items: [
              {
                id: "open-item-comments",
                label: "댓글 · 상세 확인",
                icon: <MessageSquare size={14} className="text-sky-500" />,
                onClick: () => onOpenComments(item.id),
              },
              {
                id: "edit-roadmap-item",
                label: "마일스톤 수정",
                icon: <Edit3 size={14} className="text-primary" />,
                variant: "primary",
                onClick: () => onOpenEditItem(item),
              },
              {
                id: "duplicate-roadmap-item",
                label: "마일스톤 복제",
                icon: <Copy size={14} />,
                onClick: () => {
                  const cloned: RoadmapItem = {
                    ...item,
                    id: generateId("item"),
                    title: `${item.title} (복사본)`,
                    comments: [],
                  };
                  onPersistRoadmap({ ...roadmap, items: [...roadmap.items, cloned] });
                  toast.success("마일스톤 항목을 복제했습니다.");
                },
              },
              {
                id: "delete-roadmap-item",
                label: "마일스톤 삭제",
                icon: <Trash2 size={14} />,
                variant: "danger",
                onClick: () => onDeleteItem(item.id),
              },
            ],
          },
        ],
      };
    }

    return {
      header: {
        title: roadmap.name,
        badge: `${roadmap.items.length}개 항목`,
        subtitle: `${roadmap.startDate} ~ ${roadmap.endDate}`,
      },
      sections: [
        {
          id: "roadmap-board-actions",
          items: [
            {
              id: "add-milestone-card",
              label: "새 마일스톤 카드 추가",
              icon: <Plus size={14} className="text-primary" />,
              variant: "primary",
              onClick: onOpenCreateItem,
            },
            {
              id: "edit-roadmap-period",
              label: "프로젝트 기간 수정",
              icon: <CalendarIcon size={14} />,
              onClick: onOpenDateModal,
            },
          ],
        },
      ],
    };
  };

  return {
    roadmapMenuState,
    openContextMenu,
    closeContextMenu,
    roadmapContextMenuView: getContextMenuView(),
  };
}
