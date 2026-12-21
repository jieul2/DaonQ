"use client";

import React from "react";
import { Edit3, Palette, Plus, Trash2, X } from "lucide-react";
import { MindmapNode } from "./types";

interface MindmapSelectionDockProps {
  node: MindmapNode;
  onAddChild: (nodeId: string) => void;
  onStartEdit: (node: MindmapNode) => void;
  onCycleColor: (nodeId: string) => void;
  onDelete: (nodeId: string) => void;
  onClearSelection: () => void;
}

export function MindmapSelectionDock({
  node,
  onAddChild,
  onStartEdit,
  onCycleColor,
  onDelete,
  onClearSelection,
}: MindmapSelectionDockProps) {
  return (
    <div
      onMouseDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className="absolute bottom-4 left-1/2 -translate-x-1/2 z-40 bg-surface-container-lowest/95 backdrop-blur-md border border-outline-variant rounded-2xl p-1.5 shadow-md flex items-center gap-1.5 animate-in fade-in slide-in-from-bottom-2 select-none"
    >
      <span className="px-2 text-xs font-bold text-on-surface truncate max-w-[110px] border-r border-outline-variant/60 hidden sm:inline">
        {node.label}
      </span>

      <button
        type="button"
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onAddChild(node.id);
        }}
        className="flex items-center gap-1 px-2.5 py-1.5 bg-primary text-on-primary rounded-xl text-xs font-bold hover:opacity-90 cursor-pointer"
        title="하위 가지 추가 (Tab)"
      >
        <Plus size={13} />
        <span>하위 추가</span>
      </button>

      <button
        type="button"
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onStartEdit(node);
        }}
        className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl hover:bg-surface-container text-on-surface-variant hover:text-on-surface text-xs font-semibold transition-colors cursor-pointer"
        title="이름 수정 (Enter)"
      >
        <Edit3 size={14} className="text-primary" />
        <span>이름 수정</span>
      </button>

      <button
        type="button"
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onCycleColor(node.id);
        }}
        className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl hover:bg-surface-container text-on-surface-variant hover:text-on-surface text-xs font-semibold transition-colors cursor-pointer"
        title="색상 변경 (C)"
      >
        <Palette size={14} className="text-secondary" />
        <span>색상 변경</span>
      </button>

      <button
        type="button"
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onDelete(node.id);
        }}
        className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl hover:bg-error/10 text-on-surface-variant hover:text-error text-xs font-semibold transition-colors cursor-pointer"
        title="노드 삭제 (Del)"
      >
        <Trash2 size={14} />
        <span>삭제</span>
      </button>

      <button
        type="button"
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onClearSelection();
        }}
        className="p-1.5 rounded-xl hover:bg-surface-container text-on-surface-variant cursor-pointer text-xs"
        title="선택 해제 (Esc)"
        aria-label="선택 해제"
      >
        <X size={14} />
      </button>
    </div>
  );
}
