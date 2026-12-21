"use client";

import React from "react";
import {
  Plus,
  Link2,
  RotateCcw,
  Edit3,
  Trash2,
  LayoutGrid,
  Copy,
} from "lucide-react";
import {
  ContextMenu,
  ContextMenuHeader,
  ContextMenuSection,
} from "@/components/common/ContextMenu";
import type { ContextMenuPoint } from "@/lib/hooks/useContextMenu";
import { ErdTable } from "../types";
import {
  ErdContextTarget,
  TABLE_COLOR_STYLES,
  TABLE_COLOR_OPTIONS,
} from "./geometry";

interface ErdContextMenuProps {
  menuState: ContextMenuPoint<ErdContextTarget> | null;
  onClose: () => void;
  onAddTable: () => void;
  onAddRelation: () => void;
  onResetView: () => void;
  onEditTable: (table: ErdTable) => void;
  onDeleteTable: (tableId: string) => void;
  onAddField: (tableId: string) => void;
  onAutoLayout?: () => void;
  onDuplicateTable?: (tableId: string) => void;
  onChangeTableColor?: (tableId: string, color: string) => void;
}

export function ErdContextMenu({
  menuState,
  onClose,
  onAddTable,
  onAddRelation,
  onResetView,
  onEditTable,
  onDeleteTable,
  onAddField,
  onAutoLayout,
  onDuplicateTable,
  onChangeTableColor,
}: ErdContextMenuProps) {
  if (!menuState) return null;

  let header: ContextMenuHeader | undefined;
  let sections: ContextMenuSection[] = [];

  if (menuState.data.type === "table") {
    const targetTable = menuState.data.table;
    const colorStyle =
      TABLE_COLOR_STYLES[targetTable.color || "primary"] ||
      TABLE_COLOR_STYLES.primary;

    header = {
      title: targetTable.name,
      subtitle: targetTable.comment || undefined,
      badge: "테이블",
      dotColor: colorStyle.swatch,
      metaChips: [{ label: "컬럼", value: `${targetTable.fields.length}개` }],
    };

    const actionItems: ContextMenuSection["items"] = [
      {
        id: "edit-table",
        label: "테이블 속성 수정",
        icon: <Edit3 size={13} className="text-primary" />,
        onClick: () => onEditTable(targetTable),
      },
      {
        id: "add-field",
        label: "새 컬럼 추가",
        icon: <Plus size={13} className="text-secondary" />,
        onClick: () => onAddField(targetTable.id),
      },
    ];

    if (onDuplicateTable) {
      actionItems.push({
        id: "duplicate-table",
        label: "테이블 복제",
        icon: <Copy size={13} className="text-blue-500" />,
        onClick: () => onDuplicateTable(targetTable.id),
      });
    }

    sections = [{ id: "table-actions", items: actionItems }];

    if (onChangeTableColor) {
      sections.push({
        id: "table-colors",
        items: [
          {
            type: "swatches",
            id: "table-color-swatches",
            label: "테마 색상 변경",
            activeId: targetTable.color || "primary",
            options: TABLE_COLOR_OPTIONS.map((opt) => ({
              id: opt.id,
              label: opt.label,
              color: opt.swatch,
              onSelect: () => onChangeTableColor(targetTable.id, opt.id),
            })),
          },
        ],
      });
    }

    sections.push({
      id: "table-danger",
      items: [
        {
          id: "delete-table",
          label: "테이블 삭제",
          icon: <Trash2 size={13} />,
          variant: "danger",
          onClick: () => onDeleteTable(targetTable.id),
        },
      ],
    });
  } else {
    const canvasActions: ContextMenuSection["items"] = [
      {
        id: "add-table",
        label: "새 테이블 추가",
        icon: <Plus size={13} className="text-primary" />,
        onClick: onAddTable,
      },
    ];

    if (onAutoLayout) {
      canvasActions.push({
        id: "auto-layout",
        label: "스마트 자동 정렬",
        icon: <LayoutGrid size={13} className="text-secondary" />,
        onClick: onAutoLayout,
      });
    }

    canvasActions.push({
      id: "add-relation",
      label: "관계선 연결 모달",
      icon: <Link2 size={13} className="text-blue-500" />,
      onClick: onAddRelation,
    });

    sections = [
      { id: "canvas-actions", items: canvasActions },
      {
        id: "canvas-view",
        items: [
          {
            id: "reset-view",
            label: "화면 초기화 (100%)",
            icon: <RotateCcw size={13} />,
            onClick: onResetView,
          },
        ],
      },
    ];
  }

  return (
    <ContextMenu
      isOpen
      x={menuState.x}
      y={menuState.y}
      onClose={onClose}
      header={header}
      sections={sections}
      minWidth={196}
    />
  );
}
