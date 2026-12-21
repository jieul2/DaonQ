"use client";

import { ThumbsUp, Trash2, X } from "lucide-react";
import type { CanvasItemData } from "./types";

interface CanvasSelectionDockProps {
  selectedItem: CanvasItemData;
  onToggleMeetingStatus: (id: string) => void;
  onVote: (id: string) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export function CanvasSelectionDock({
  selectedItem,
  onToggleMeetingStatus,
  onVote,
  onDelete,
  onClose,
}: CanvasSelectionDockProps) {
  return (
    <div
      onMouseDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className="absolute bottom-3 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1.5 px-3 py-1.5 bg-surface-container-lowest border border-outline-variant rounded-xl shadow-md animate-in slide-in-from-bottom-2 duration-150 select-none"
    >
      <span className="text-[11px] font-bold text-on-surface truncate max-w-[120px] px-1">
        {selectedItem.type === "meeting_card" ? "회의 안건" : "메모지"}
      </span>
      <div className="h-3.5 w-px bg-outline-variant" />
      {selectedItem.type === "meeting_card" && (
        <button
          type="button"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => onToggleMeetingStatus(selectedItem._id)}
          className="flex items-center gap-1 px-2 py-1 rounded-lg bg-surface-container hover:bg-surface-container-high text-[11px] font-bold text-on-surface cursor-pointer"
        >
          상태 변경
        </button>
      )}
      <button
        type="button"
        onMouseDown={(e) => e.stopPropagation()}
        onClick={() => onVote(selectedItem._id)}
        className="flex items-center gap-1 px-2 py-1 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary text-[11px] font-bold cursor-pointer"
      >
        <ThumbsUp size={11} />
        <span>{selectedItem.votes || 0}</span>
      </button>
      <button
        type="button"
        onMouseDown={(e) => e.stopPropagation()}
        onClick={() => {
          onDelete(selectedItem._id);
          onClose();
        }}
        className="flex items-center gap-1 px-2 py-1 rounded-lg bg-error/10 hover:bg-error/20 text-error text-[11px] font-bold cursor-pointer"
      >
        <Trash2 size={11} />
        <span>삭제</span>
      </button>
      <button
        type="button"
        onMouseDown={(e) => e.stopPropagation()}
        onClick={onClose}
        className="p-1 rounded-lg hover:bg-surface-container text-on-surface-variant cursor-pointer"
        title="선택 해제"
        aria-label="선택 해제"
      >
        <X size={13} />
      </button>
    </div>
  );
}
