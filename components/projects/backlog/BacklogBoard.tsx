"use client";

import React from "react";
import { Plus } from "lucide-react";
import type { BacklogItem } from "@/lib/roadmapTypes";
import { ScrollArea } from "@/components/ui/ScrollArea";
import { BacklogCard, GhostBacklogCard } from "../BacklogCard";
import type { BacklogColumnDef, BacklogContextTarget } from "../BacklogContextMenu";

interface BacklogBoardProps {
  columns: BacklogColumnDef[];
  kanbanBacklogs: BacklogItem[];
  draggingItemId: string | null;
  draggingItem: BacklogItem | null;
  dragOverCol: BacklogItem["status"] | null;
  dragOverTargetIndex: number | null;
  onColDragOver: (e: React.DragEvent, colId: BacklogItem["status"], fallbackIndex: number) => void;
  onCardDragOver: (e: React.DragEvent, colId: BacklogItem["status"], index: number) => void;
  onDragStart: (e: React.DragEvent, id: string) => void;
  onDragEnd: () => void;
  onDrop: (e: React.DragEvent, targetCol: BacklogItem["status"]) => void;
  onOpenCreateModal: (colId: BacklogItem["status"]) => void;
  onViewClick: (item: BacklogItem) => void;
  onShareClick: (id: string) => void;
  onEditClick: (item: BacklogItem) => void;
  onDeleteClick: (id: string) => void;
  onPromoteClick: (item: BacklogItem) => void;
  onCompleteClick: (item: BacklogItem) => void;
  onOpenContextMenu: (e: React.MouseEvent, target: BacklogContextTarget) => void;
}

export function BacklogBoard({
  columns,
  kanbanBacklogs,
  draggingItemId,
  draggingItem,
  dragOverCol,
  dragOverTargetIndex,
  onColDragOver,
  onCardDragOver,
  onDragStart,
  onDragEnd,
  onDrop,
  onOpenCreateModal,
  onViewClick,
  onShareClick,
  onEditClick,
  onDeleteClick,
  onPromoteClick,
  onCompleteClick,
  onOpenContextMenu,
}: BacklogBoardProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5 items-start">
      {columns.map((col) => {
        const colItems = kanbanBacklogs.filter((b) => b.status === col.id);
        const isOver = dragOverCol === col.id;

        return (
          <div
            key={col.id}
            onDragOver={(e) => onColDragOver(e, col.id, colItems.length)}
            onDragLeave={onDragEnd}
            onDrop={(e) => onDrop(e, col.id)}
            onContextMenu={(e) =>
              onOpenContextMenu(e, { kind: "column", col, count: colItems.length })
            }
            className={`flex flex-col bg-surface-container-lowest border rounded-lg p-2.5 transition-colors min-h-[480px] ${
              isOver
                ? "border-primary/60 bg-primary/[0.02]"
                : "border-outline-variant"
            }`}
          >
            <div className="flex items-center justify-between px-1 pb-2 mb-2 border-b border-outline-variant">
              <div className="flex items-center gap-2 min-w-0">
                <h3 className="text-sm font-semibold text-on-surface truncate">
                  {col.label}
                </h3>
                <span className="px-1.5 py-0.5 rounded bg-surface-container text-on-surface-variant text-[11px] tabular-nums shrink-0">
                  {colItems.length}
                </span>
              </div>

              <button
                type="button"
                onClick={() => onOpenCreateModal(col.id)}
                className="p-1 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container cursor-pointer"
                title="항목 추가"
                aria-label={`${col.label}에 항목 추가`}
              >
                <Plus size={14} />
              </button>
            </div>

            <ScrollArea
              orientation="vertical"
              maxHeight="calc(100vh - 280px)"
              className="flex-1 space-y-2 pr-0.5"
            >
              {colItems.length === 0 && (!isOver || dragOverTargetIndex !== 0) ? (
                <div className="py-10 text-center text-on-surface-variant text-xs border border-dashed border-outline-variant rounded-md">
                  항목 없음
                </div>
              ) : (
                colItems.map((item, idx) => {
                  const isGhostHere =
                    isOver && dragOverTargetIndex === idx && draggingItemId !== item.id;

                  return (
                    <React.Fragment key={item.id}>
                      {isGhostHere && draggingItem && <GhostBacklogCard item={draggingItem} />}

                      <BacklogCard
                        item={item}
                        colId={col.id}
                        index={idx}
                        isDragging={draggingItemId === item.id}
                        onDragStart={onDragStart}
                        onDragOver={onCardDragOver}
                        onViewClick={onViewClick}
                        onShareClick={onShareClick}
                        onEditClick={onEditClick}
                        onDeleteClick={onDeleteClick}
                        onPromoteClick={onPromoteClick}
                        onCompleteClick={onCompleteClick}
                        onContextMenu={(e, targetItem) =>
                          onOpenContextMenu(e, { kind: "card", item: targetItem })
                        }
                      />
                    </React.Fragment>
                  );
                })
              )}

              {isOver &&
                (dragOverTargetIndex === colItems.length ||
                  (colItems.length === 0 && dragOverTargetIndex === 0)) &&
                draggingItem &&
                draggingItemId !== draggingItem.id && <GhostBacklogCard item={draggingItem} />}
            </ScrollArea>

            <button
              type="button"
              onClick={() => onOpenCreateModal(col.id)}
              className="mt-2 w-full py-1.5 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low text-xs font-medium rounded-md transition-colors flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus size={13} />
              <span>추가</span>
            </button>
          </div>
        );
      })}
    </div>
  );
}
