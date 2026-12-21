import {
  Plus,
  RotateCcw,
  Trash2,
  ThumbsUp,
  CheckSquare,
  LayoutGrid,
  Copy,
} from "lucide-react";
import type { ContextMenuHeader, ContextMenuSection } from "@/components/common/ContextMenu";
import { COLOR_PRESETS, SWATCH_HEX_MAP, type CanvasContextMenuData, type CanvasItemData } from "./types";

interface BuildCanvasContextMenuParams {
  menuData: CanvasContextMenuData | null | undefined;
  itemCount: number;
  onSetMeetingStatus: (id: string, status: "todo" | "in_progress" | "done") => void;
  onChangeItemColor: (id: string, color: string) => void;
  onDuplicateItem: (item: CanvasItemData) => void;
  onVote: (id: string) => void;
  onDeleteItem: (id: string) => void;
  onAddSticky: () => void;
  onAddMeetingCard: () => void;
  onAutoLayout: () => void;
  onResetView: () => void;
}

export function buildCanvasContextMenu({
  menuData,
  itemCount,
  onSetMeetingStatus,
  onChangeItemColor,
  onDuplicateItem,
  onVote,
  onDeleteItem,
  onAddSticky,
  onAddMeetingCard,
  onAutoLayout,
  onResetView,
}: BuildCanvasContextMenuParams): {
  header?: ContextMenuHeader;
  sections: ContextMenuSection[];
} {
  if (!menuData) return { sections: [] };
  const { type, targetItem } = menuData;

  if (type === "item" && targetItem) {
    const isMeeting = targetItem.type === "meeting_card";
    const statusLabel =
      targetItem.meetingStatus === "done"
        ? "완료"
        : targetItem.meetingStatus === "in_progress"
        ? "진행중"
        : "회의 안건";

    return {
      header: {
        title: `${targetItem.authorName || "참여자"}의 ${isMeeting ? "회의 안건" : "포스트잇"}`,
        subtitle: targetItem.content?.trim() || "내용 없음",
        badge: isMeeting ? statusLabel : `투표 ${targetItem.votes || 0}`,
        dotColor: SWATCH_HEX_MAP[targetItem.color] || "#fcd34d",
      },
      sections: [
        ...(isMeeting
          ? [
              {
                id: "meeting-status-section",
                items: [
                  {
                    type: "pills" as const,
                    id: "meeting-status-pills",
                    label: "안건 진행 상태",
                    activeId: targetItem.meetingStatus || "todo",
                    options: [
                      { id: "todo", label: "회의 안건" },
                      { id: "in_progress", label: "진행중" },
                      { id: "done", label: "완료" },
                    ].map((opt) => ({
                      id: opt.id,
                      label: opt.label,
                      onSelect: () => {
                        onSetMeetingStatus(
                          targetItem._id,
                          opt.id as "todo" | "in_progress" | "done",
                        );
                      },
                    })),
                  },
                ],
              },
            ]
          : []),
        {
          id: "canvas-color-section",
          items: [
            {
              type: "swatches",
              id: "canvas-item-colors",
              label: "배경 색상 변경",
              activeId: targetItem.color,
              options: COLOR_PRESETS.map((c) => ({
                id: c.id,
                label: c.name,
                color: SWATCH_HEX_MAP[c.id] || "#fcd34d",
                onSelect: () => onChangeItemColor(targetItem._id, c.id),
              })),
            },
          ],
        },
        {
          id: "canvas-item-actions",
          items: [
            {
              id: "duplicate-canvas-item",
              label: "아이템 복제",
              icon: <Copy size={14} className="text-primary" />,
              onClick: () => onDuplicateItem(targetItem),
            },
            {
              id: "vote-canvas-item",
              label: `투표 (+1 · 현재 ${targetItem.votes || 0})`,
              icon: <ThumbsUp size={14} className="text-secondary" />,
              onClick: () => onVote(targetItem._id),
            },
            {
              id: "delete-canvas-item",
              label: "아이템 삭제",
              icon: <Trash2 size={14} />,
              variant: "danger",
              onClick: () => onDeleteItem(targetItem._id),
            },
          ],
        },
      ],
    };
  }

  return {
    header: {
      title: "아이디어 캔버스",
      badge: `${itemCount}개 객체`,
      subtitle: "원하는 위치에 포스트잇이나 회의 안건 카드를 추가하세요",
    },
    sections: [
      {
        id: "canvas-create-actions",
        items: [
          {
            id: "new-sticky",
            label: "새 포스트잇 메모 추가",
            shortcut: "N",
            icon: <Plus size={14} className="text-primary" />,
            variant: "primary",
            onClick: onAddSticky,
          },
          {
            id: "new-meeting-card",
            label: "새 회의 안건 카드 추가",
            shortcut: "M",
            icon: <CheckSquare size={14} className="text-secondary" />,
            onClick: onAddMeetingCard,
          },
        ],
      },
      {
        id: "canvas-layout-actions",
        items: [
          {
            id: "auto-layout",
            label: "스마트 자동 정렬",
            icon: <LayoutGrid size={14} className="text-emerald-500" />,
            onClick: onAutoLayout,
          },
          {
            id: "reset-canvas-view",
            label: "화면 초기화 (100%)",
            icon: <RotateCcw size={14} />,
            onClick: onResetView,
          },
        ],
      },
    ],
  };
}
