"use client";

import React, { useMemo } from "react";
import { Edit2, LayoutGrid, Plus, RotateCcw, Trash2 } from "lucide-react";
import {
  ContextMenu,
  ContextMenuHeader,
  ContextMenuSection,
} from "@/components/common/ContextMenu";
import { COLOR_KEYS, COLOR_MAP, ContextMenuState, MindmapNode } from "./types";

interface MindmapContextMenuProps {
  menuState: ContextMenuState;
  nodes: MindmapNode[];
  onClose: () => void;
  onAddChildNode: (parentNodeId: string) => void;
  onAddRootNode: (clientX: number, clientY: number) => void;
  onStartEditingNode: (node: MindmapNode) => void;
  onAutoLayout: () => void;
  onChangeNodeColor: (nodeId: string, color: string) => void;
  onDeleteNode: (nodeId: string) => void;
  onResetZoom: () => void;
}

export function MindmapContextMenu({
  menuState,
  nodes,
  onClose,
  onAddChildNode,
  onAddRootNode,
  onStartEditingNode,
  onAutoLayout,
  onChangeNodeColor,
  onDeleteNode,
  onResetZoom,
}: MindmapContextMenuProps) {
  const targetNode = menuState.targetNodeId
    ? nodes.find((n) => n.id === menuState.targetNodeId) || null
    : null;

  const { header, sections } = useMemo<{
    header: ContextMenuHeader;
    sections: ContextMenuSection[];
  }>(() => {
    if (targetNode) {
      const colorDef = COLOR_MAP[targetNode.color || "primary"] || COLOR_MAP.primary;
      const directChildCount = nodes.filter((n) => n.parentId === targetNode.id).length;

      return {
        header: {
          title: targetNode.label,
          badge: targetNode.isRoot ? "중심 주제" : "가지 노드",
          dotColor: colorDef.fill,
          metaChips: [{ label: "하위", value: `${directChildCount}개` }],
        },
        sections: [
          {
            id: "node-actions",
            title: "노드 옵션",
            items: [
              {
                id: "add-child",
                label: "하위 가지 추가",
                icon: <Plus size={14} />,
                shortcut: "Tab",
                variant: "primary",
                onClick: () => onAddChildNode(targetNode.id),
              },
              {
                id: "edit-node",
                label: "이름 수정",
                icon: <Edit2 size={13} />,
                shortcut: "Enter",
                onClick: () => onStartEditingNode(targetNode),
              },
              {
                id: "auto-layout",
                label: "계층 구조 자동 정렬",
                icon: <LayoutGrid size={13} />,
                onClick: onAutoLayout,
              },
            ],
          },
          {
            id: "node-theme",
            items: [
              {
                type: "swatches",
                id: "color-swatches",
                label: "노드 테마 변경",
                activeId: targetNode.color || "primary",
                options: COLOR_KEYS.map((colorKey) => ({
                  id: colorKey,
                  label: COLOR_MAP[colorKey].label,
                  color: COLOR_MAP[colorKey].fill,
                  onSelect: () => onChangeNodeColor(targetNode.id, colorKey),
                })),
              },
            ],
          },
          {
            id: "node-danger",
            items: [
              {
                id: "delete-node",
                label: "노드 및 하위 가지 삭제",
                icon: <Trash2 size={13} />,
                shortcut: "Del",
                variant: "danger",
                onClick: () => onDeleteNode(targetNode.id),
              },
            ],
          },
        ],
      };
    }

    return {
      header: {
        title: "캔버스 옵션",
        subtitle: "빈 영역에서 새 중심 주제를 추가하거나 배치를 정리하세요.",
      },
      sections: [
        {
          id: "canvas-actions",
          items: [
            {
              id: "add-root",
              label: "여기에 새 중심 노드 생성",
              icon: <Plus size={14} />,
              variant: "primary",
              onClick: () => onAddRootNode(menuState.x, menuState.y),
            },
            {
              id: "auto-layout",
              label: "계층 구조 자동 정렬",
              icon: <LayoutGrid size={13} />,
              onClick: onAutoLayout,
            },
            {
              id: "reset-zoom",
              label: "캔버스 줌 리셋 (100%)",
              icon: <RotateCcw size={13} />,
              onClick: onResetZoom,
            },
          ],
        },
      ],
    };
  }, [
    targetNode,
    nodes,
    menuState.x,
    menuState.y,
    onAddChildNode,
    onAddRootNode,
    onStartEditingNode,
    onAutoLayout,
    onChangeNodeColor,
    onDeleteNode,
    onResetZoom,
  ]);

  return (
    <ContextMenu
      isOpen={menuState.visible}
      x={menuState.x}
      y={menuState.y}
      onClose={onClose}
      header={header}
      sections={sections}
      minWidth={220}
    />
  );
}
