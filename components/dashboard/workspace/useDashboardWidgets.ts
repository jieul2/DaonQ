"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { getDaonqStorage } from "@/lib/storage";
import { DEFAULT_WIDGETS, type WidgetItem } from "./types";

export function useDashboardWidgets() {
  // 초기 렌더링 SSR 일관성 유지
  const [widgets, setWidgets] = useState<WidgetItem[]>(DEFAULT_WIDGETS);
  const [isWidgetMenuOpen, setIsWidgetMenuOpen] = useState(false);
  const widgetMenuRef = useRef<HTMLDivElement>(null);
  const [draggingWidgetId, setDraggingWidgetId] = useState<string | null>(null);
  const [dragOverWidgetId, setDragOverWidgetId] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (typeof window !== "undefined") {
        const saved = getDaonqStorage("daonq_dashboard_flat_widgets");
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed) && parsed.length > 0) {
              const removedIds = new Set(["favorite_contacts", "recent_files", "quick_exam"]);
              const filtered: WidgetItem[] = parsed.filter(
                (w: WidgetItem) => w && w.id && !removedIds.has(w.id)
              );
              // 신규 추가된 알림 위젯이 기존 저장 목록에 없으면 기본 표시로 추가
              if (!filtered.some((w) => w.id === "notifications")) {
                filtered.splice(Math.min(2, filtered.length), 0, {
                  id: "notifications",
                  title: "알림",
                  visible: true,
                });
              }
              setWidgets(filtered);
            }
          } catch {}
        }
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const persistWidgets = useCallback((newWidgets: WidgetItem[]) => {
    setWidgets(newWidgets);
    if (typeof window !== "undefined") {
      localStorage.setItem("daonq_dashboard_flat_widgets", JSON.stringify(newWidgets));
    }
  }, []);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (widgetMenuRef.current && !widgetMenuRef.current.contains(e.target as Node)) {
        setIsWidgetMenuOpen(false);
      }
    };
    if (isWidgetMenuOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
    }
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [isWidgetMenuOpen]);

  const visibleWidgets = useMemo(() => widgets.filter((w) => w.visible), [widgets]);

  const handleDragStart = useCallback((e: React.DragEvent, id: string) => {
    // 위젯을 잡고 이동할 때 이전에 선택된 텍스트 선택 영역 즉시 해제 (잔상 방지)
    if (typeof window !== "undefined") {
      window.getSelection()?.removeAllRanges();
    }
    e.dataTransfer.setData("text/plain", id);
    e.dataTransfer.effectAllowed = "move";
    setDraggingWidgetId(id);
  }, []);

  const handleDragOver = useCallback(
    (e: React.DragEvent, id: string) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      if (dragOverWidgetId !== id) {
        setDragOverWidgetId(id);
      }
    },
    [dragOverWidgetId]
  );

  const handleDragEnd = useCallback(() => {
    setDraggingWidgetId(null);
    setDragOverWidgetId(null);
  }, []);

  useEffect(() => {
    if (!draggingWidgetId) return;
    const handleGlobalDrop = (e: DragEvent) => {
      if (!e.defaultPrevented) {
        handleDragEnd();
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleDragEnd();
      }
    };
    window.addEventListener("dragend", handleDragEnd);
    window.addEventListener("drop", handleGlobalDrop);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("dragend", handleDragEnd);
      window.removeEventListener("drop", handleGlobalDrop);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [draggingWidgetId, handleDragEnd]);

  const handleDrop = useCallback(
    (e: React.DragEvent, targetId: string) => {
      e.preventDefault();
      const sourceId = e.dataTransfer.getData("text/plain") || draggingWidgetId;
      handleDragEnd();

      if (!sourceId || sourceId === targetId) return;

      const sourceIdx = widgets.findIndex((w) => w.id === sourceId);
      const targetIdx = widgets.findIndex((w) => w.id === targetId);
      if (sourceIdx === -1 || targetIdx === -1) return;

      const reordered = [...widgets];
      const [moved] = reordered.splice(sourceIdx, 1);
      reordered.splice(targetIdx, 0, moved);
      persistWidgets(reordered);
    },
    [draggingWidgetId, handleDragEnd, persistWidgets, widgets]
  );

  const handleToggleWidget = useCallback(
    (id: string) => {
      const updated = widgets.map((w) => (w.id === id ? { ...w, visible: !w.visible } : w));
      persistWidgets(updated);
    },
    [persistWidgets, widgets]
  );

  const handleHideWidget = useCallback(
    (id: string) => {
      const updated = widgets.map((w) => (w.id === id ? { ...w, visible: false } : w));
      persistWidgets(updated);
    },
    [persistWidgets, widgets]
  );

  const handleMoveWidgetInAll = useCallback(
    (id: string, direction: "up" | "down") => {
      const currentIndex = widgets.findIndex((w) => w.id === id);
      if (currentIndex === -1) return;
      const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
      if (targetIndex < 0 || targetIndex >= widgets.length) return;

      const reordered = [...widgets];
      const [moved] = reordered.splice(currentIndex, 1);
      reordered.splice(targetIndex, 0, moved);
      persistWidgets(reordered);
    },
    [persistWidgets, widgets]
  );

  const handleMoveVisibleWidget = useCallback(
    (id: string, direction: "up" | "down") => {
      const visibleIdx = visibleWidgets.findIndex((w) => w.id === id);
      if (visibleIdx === -1) return;
      const targetVisibleIdx = direction === "up" ? visibleIdx - 1 : visibleIdx + 1;
      if (targetVisibleIdx < 0 || targetVisibleIdx >= visibleWidgets.length) return;

      const targetId = visibleWidgets[targetVisibleIdx].id;
      const sourceIdx = widgets.findIndex((w) => w.id === id);
      const targetIdx = widgets.findIndex((w) => w.id === targetId);
      if (sourceIdx === -1 || targetIdx === -1) return;

      const reordered = [...widgets];
      const [moved] = reordered.splice(sourceIdx, 1);
      reordered.splice(targetIdx, 0, moved);
      persistWidgets(reordered);
    },
    [persistWidgets, visibleWidgets, widgets]
  );

  return {
    widgets,
    visibleWidgets,
    isWidgetMenuOpen,
    setIsWidgetMenuOpen,
    widgetMenuRef,
    draggingWidgetId,
    dragOverWidgetId,
    handleDragStart,
    handleDragOver,
    handleDragEnd,
    handleDrop,
    handleToggleWidget,
    handleHideWidget,
    handleMoveWidgetInAll,
    handleMoveVisibleWidget,
  };
}
