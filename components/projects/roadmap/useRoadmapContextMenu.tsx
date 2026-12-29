"use client";

import React from "react";
import {
  Calendar as CalendarIcon,
  Plus,
  MessageSquare,
  Trash2,
  FolderGit2,
  CheckCheck,
  RotateCcw,
  Edit3,
  Copy,
} from "lucide-react";
import { BacklogItem, ProjectRoadmap, RoadmapItem } from "@/lib/roadmapTypes";
import { toast } from "@/lib/toast";
import { type ContextMenuHeader, type ContextMenuSection } from "@/components/common/ContextMenu";
import { useContextMenu } from "@/lib/hooks/useContextMenu";
import { BAR_COLOR_OPTIONS, DEFAULT_BAR_COLOR, RoadmapContextTarget } from "./types";
import { formatShortDate, generateId } from "./timelineUtils";

interface UseRoadmapContextMenuOptions {
  roadmap: ProjectRoadmap | null;
  readOnly?: boolean;
  onOpenProject: (projectId: string) => void;
  onCompleteProject: (proj: BacklogItem) => void;
  onRestoreProject: (proj: BacklogItem) => void;
  onPersistRoadmap: (updated: ProjectRoadmap) => Promise<void>;
  onOpenComments: (itemId: string) => void;
  onOpenEditItem: (item: RoadmapItem) => void;
  onDeleteItem: (itemId: string) => void;
  onOpenCreateItem: () => void;
  onOpenDateModal: () => void;
}

export function useRoadmapContextMenu({
  roadmap,
  readOnly = false,
  onOpenProject,
  onCompleteProject,
  onRestoreProject,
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
      const periodText =
        proj.startDate && proj.endDate
          ? `${formatShortDate(proj.startDate)} ~ ${formatShortDate(proj.endDate)}`
          : "기간 미지정";
      return {
        header: {
          title: proj.title,
          badge: proj.status === "completed" ? "완료됨" : "진행 중",
          metaChips: [{ label: "기간", value: periodText }],
        },
        sections: [
          {
            id: "proj-actions",
            items: [
              {
                id: "open-proj-roadmap",
                label: "로드맵 열기",
                icon: <FolderGit2 size={14} className="text-primary" />,
                variant: "primary",
                onClick: () => onOpenProject(proj.id),
              },
              ...(proj.status === "completed"
                ? [
                    {
                      id: "restore-proj",
                      label: "진행 중으로 복원",
                      icon: <RotateCcw size={14} />,
                      onClick: () => onRestoreProject(proj),
                    },
                  ]
                : [
                    {
                      id: "complete-proj",
                      label: "완료 처리",
                      icon: <CheckCheck size={14} />,
                      onClick: () => onCompleteProject(proj),
                    },
                  ]),
            ],
          },
        ],
      };
    }

    if (!roadmap) return { sections: [] };

    if (target.kind === "item") {
      const item = target.item;
      return {
        header: {
          title: item.title,
          dotColor: item.color || DEFAULT_BAR_COLOR,
          badge: `댓글 ${item.comments?.length || 0}`,
          metaChips: [
            {
              label: "기간",
              value: `${formatShortDate(item.startDate)} ~ ${formatShortDate(item.endDate)}`,
            },
            ...(item.assignee ? [{ label: "담당", value: item.assignee }] : []),
          ],
        },
        sections: [
          ...(!readOnly
            ? [
                {
                  id: "roadmap-bar-color",
                  items: [
                    {
                      type: "swatches" as const,
                      id: "bar-color",
                      label: "색상 변경",
                      activeId: item.color || DEFAULT_BAR_COLOR,
                      options: BAR_COLOR_OPTIONS.slice(0, 5).map((c) => ({
                        id: c.id,
                        label: c.label,
                        color: c.color,
                        onSelect: () => {
                          const updatedItems = roadmap.items.map((it) =>
                            it.id === item.id ? { ...it, color: c.color } : it
                          );
                          onPersistRoadmap({ ...roadmap, items: updatedItems });
                          toast.success(`색상을 '${c.label}'(으)로 변경했습니다.`);
                        },
                      })),
                    },
                  ],
                },
              ]
            : []),
          {
            id: "roadmap-item-actions",
            items: [
              {
                id: "open-item-comments",
                label: "댓글 보기",
                icon: <MessageSquare size={14} />,
                onClick: () => onOpenComments(item.id),
              },
              ...(!readOnly
                ? [
                    {
                      id: "edit-roadmap-item",
                      label: "항목 수정",
                      icon: <Edit3 size={14} className="text-primary" />,
                      variant: "primary" as const,
                      onClick: () => onOpenEditItem(item),
                    },
                    {
                      id: "duplicate-roadmap-item",
                      label: "항목 복제",
                      icon: <Copy size={14} />,
                      onClick: () => {
                        const cloned: RoadmapItem = {
                          ...item,
                          id: generateId("item"),
                          title: `${item.title} (복사본)`,
                          comments: [],
                        };
                        onPersistRoadmap({ ...roadmap, items: [...roadmap.items, cloned] });
                        toast.success("일정 항목을 복제했습니다.");
                      },
                    },
                    {
                      id: "delete-roadmap-item",
                      label: "항목 삭제",
                      icon: <Trash2 size={14} />,
                      variant: "danger" as const,
                      onClick: () => onDeleteItem(item.id),
                    },
                  ]
                : []),
            ],
          },
        ],
      };
    }

    if (readOnly) return { sections: [] };

    return {
      header: {
        title: roadmap.name,
        badge: `${roadmap.items.length}개 항목`,
        subtitle: `${formatShortDate(roadmap.startDate)} ~ ${formatShortDate(roadmap.endDate)}`,
      },
      sections: [
        {
          id: "roadmap-board-actions",
          items: [
            {
              id: "add-milestone-card",
              label: "일정 항목 추가",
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
