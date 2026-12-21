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
  expandedCardIds: Set<string>;
  onColDragOver: (e: React.DragEvent, colId: BacklogItem["status"], fallbackIndex: number) => void;
  onCardDragOver: (e: React.DragEvent, colId: BacklogItem["status"], index: number) => void;
  onDragStart: (e: React.DragEvent, id: string) => void;
  onDragEnd: () => void;
  onDrop: (e: React.DragEvent, targetCol: BacklogItem["status"]) => void;
  onToggleExpand: (id: string) => void;
  onOpenCreateModal: (colId: BacklogItem["status"]) => void;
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
  expandedCardIds,
  onColDragOver,
  onCardDragOver,
  onDragStart,
  onDragEnd,
  onDrop,
  onToggleExpand,
  onOpenCreateModal,
  onShareClick,
  onEditClick,
  onDeleteClick,
  onPromoteClick,
  onCompleteClick,
  onOpenContextMenu,
}: BacklogBoardProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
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
            className={`flex flex-col bg-surface-container-lowest border rounded-lg p-3 transition-colors min-h-[560px] ${
              isOver
                ? "border-on-surface-variant/45 bg-surface-container-low/50"
                : "border-outline-variant"
            }`}
          >
            <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-outline-variant">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-primary" />
                <div>
                  <h3 className="font-semibold text-sm text-on-surface leading-tight">
                    {col.label}
                  </h3>
                  <p className="text-xs text-on-surface-variant font-light leading-tight">
                    {col.subLabel}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <span className="px-1.5 py-0.5 rounded bg-surface-container text-on-surface-variant text-xs font-mono font-medium">
                  {colItems.length}
                </span>
                <button
                  type="button"
                  onClick={() => onOpenCreateModal(col.id)}
                  className="p-1 rounded text-on-surface-variant hover:text-on-surface cursor-pointer"
                  title="이 컬럼에 백로그 추가"
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>

            <ScrollArea
              orientation="vertical"
              maxHeight="calc(100vh - 280px)"
              className="flex-1 space-y-2.5 pr-1"
            >
              {colItems.length === 0 && (!isOver || dragOverTargetIndex !== 0) ? (
                <div className="py-14 text-center text-on-surface-variant text-sm border border-dashed border-outline-variant rounded-md font-light">
                  비어 있음
                  <br />
                  <span className="text-xs opacity-75">+ 로 추가 또는 여기로 드래그</span>
                </div>
              ) : (
                colItems.map((item, idx) => {
                  const isGhostHere =
                    isOver && dragOverTargetIndex === idx && draggingItemId !== item.id;
                  const isExpanded = expandedCardIds.has(item.id);

                  return (
                    <React.Fragment key={item.id}>
                      {isGhostHere && draggingItem && <GhostBacklogCard item={draggingItem} />}

                      <BacklogCard
                        item={item}
                        colId={col.id}
                        index={idx}
                        isDragging={draggingItemId === item.id}
                        isExpanded={isExpanded}
                        onDragStart={onDragStart}
                        onDragOver={onCardDragOver}
                        onToggleExpand={onToggleExpand}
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
              className="mt-2.5 w-full py-2 bg-surface-container-low hover:bg-surface-container text-on-surface-variant hover:text-on-surface text-sm font-medium rounded-md border border-dashed border-outline-variant transition-colors flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus size={14} />
              <span>항목 추가</span>
            </button>
          </div>
        );
      })}
    </div>
  );
}
