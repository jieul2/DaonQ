"use client";

import { useState, useMemo, useCallback } from "react";
import type React from "react";
import type { BacklogItem } from "@/lib/roadmapTypes";

interface UseBacklogDragAndDropOptions {
  backlogs: BacklogItem[];
  onPersist: (items: BacklogItem[], immediate?: boolean) => void;
  onRequestPromote: (item: BacklogItem) => void;
}

export function useBacklogDragAndDrop({
  backlogs,
  onPersist,
  onRequestPromote,
}: UseBacklogDragAndDropOptions) {
  const [draggingItemId, setDraggingItemId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<BacklogItem["status"] | null>(null);
  const [dragOverTargetIndex, setDragOverTargetIndex] = useState<number | null>(null);

  const draggingItem = useMemo(
    () => backlogs.find((b) => b.id === draggingItemId) || null,
    [backlogs, draggingItemId]
  );

  const handleDragStart = useCallback((e: React.DragEvent, id: string) => {
    // 카드 이동 시 기존 텍스트 선택 영역 즉시 해제 (잔상 방지)
    if (typeof window !== "undefined") {
      window.getSelection()?.removeAllRanges();
    }
    e.dataTransfer.setData("text/plain", id);
    setDraggingItemId(id);
  }, []);

  const handleColDragOver = useCallback(
    (e: React.DragEvent, colId: BacklogItem["status"], fallbackIndex: number) => {
      e.preventDefault();
      if (dragOverCol !== colId) setDragOverCol(colId);
      if (dragOverTargetIndex === null) setDragOverTargetIndex(fallbackIndex);
    },
    [dragOverCol, dragOverTargetIndex]
  );

  const handleCardDragOver = useCallback(
    (e: React.DragEvent, colId: BacklogItem["status"], index: number) => {
      e.preventDefault();
      e.stopPropagation();
      if (dragOverCol !== colId) setDragOverCol(colId);
      if (dragOverTargetIndex !== index) setDragOverTargetIndex(index);
    },
    [dragOverCol, dragOverTargetIndex]
  );

  const handleDragEnd = useCallback(() => {
    setDraggingItemId(null);
    setDragOverCol(null);
    setDragOverTargetIndex(null);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent, targetCol: BacklogItem["status"]) => {
      e.preventDefault();
      const id = e.dataTransfer.getData("text/plain") || draggingItemId;
      const insertIndex = dragOverTargetIndex;

      setDragOverCol(null);
      setDragOverTargetIndex(null);
      setDraggingItemId(null);

      if (!id) return;

      // 'promoted' 컬럼으로 드래그 시 프로젝트 전환 모달 오픈
      if (targetCol === "promoted") {
        const targetItem = backlogs.find((b) => b.id === id);
        if (targetItem && targetItem.status !== "promoted") {
          onRequestPromote(targetItem);
          return;
        }
      }

      const targetItem = backlogs.find((b) => b.id === id);
      if (!targetItem) return;

      const remaining = backlogs.filter((b) => b.id !== id);
      const updatedItem: BacklogItem = { ...targetItem, status: targetCol };

      const colItems = remaining.filter((b) => b.status === targetCol);
      const otherItems = remaining.filter((b) => b.status !== targetCol);

      if (insertIndex !== null && insertIndex >= 0 && insertIndex <= colItems.length) {
        colItems.splice(insertIndex, 0, updatedItem);
        onPersist([...otherItems, ...colItems]);
      } else {
        onPersist([updatedItem, ...remaining]);
      }
    },
    [backlogs, draggingItemId, dragOverTargetIndex, onPersist, onRequestPromote]
  );

  return {
    draggingItemId,
    dragOverCol,
    dragOverTargetIndex,
    draggingItem,
    handleDragStart,
    handleColDragOver,
    handleCardDragOver,
    handleDragEnd,
    handleDrop,
  };
}
