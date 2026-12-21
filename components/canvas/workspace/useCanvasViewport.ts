"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { toast } from "@/lib/toast";
import type { CanvasItemData, CanvasViewportState } from "./types";

interface UseCanvasViewportParams {
  enabled: boolean;
  items: CanvasItemData[];
  setItems: React.Dispatch<React.SetStateAction<CanvasItemData[]>>;
  onPersistPosition: (id: string, x: number, y: number) => Promise<void>;
  onAddSticky: (viewport: CanvasViewportState) => void;
  onAddMeetingCard: (viewport: CanvasViewportState) => void;
  onDeleteItem: (id: string) => void;
  onClearSticker: () => void;
}

export function useCanvasViewport({
  enabled,
  items,
  setItems,
  onPersistPosition,
  onAddSticky,
  onAddMeetingCard,
  onDeleteItem,
  onClearSticker,
}: UseCanvasViewportParams) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const panStartRef = useRef({ x: 0, y: 0, initialPanX: 0, initialPanY: 0 });
  const pinchDistRef = useRef<number | null>(null);
  const dragOffsetRef = useRef({ x: 0, y: 0 });

  const [zoomLevel, setZoomLevel] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [isHandToolActive, setIsHandToolActive] = useState(false);
  const [isSpaceHeld, setIsSpaceHeld] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [draggingItemId, setDraggingItemId] = useState<string | null>(null);

  const selectedItemIdRef = useRef<string | null>(selectedItemId);
  const itemsRef = useRef<CanvasItemData[]>(items);
  const panOffsetRef = useRef(panOffset);
  const zoomLevelRef = useRef(zoomLevel);
  const callbacksRef = useRef({
    onAddSticky,
    onAddMeetingCard,
    onDeleteItem,
    onClearSticker,
  });

  useEffect(() => {
    selectedItemIdRef.current = selectedItemId;
  }, [selectedItemId]);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    panOffsetRef.current = panOffset;
    zoomLevelRef.current = zoomLevel;
  }, [panOffset, zoomLevel]);

  useEffect(() => {
    callbacksRef.current = {
      onAddSticky,
      onAddMeetingCard,
      onDeleteItem,
      onClearSticker,
    };
  }, [onAddSticky, onAddMeetingCard, onDeleteItem, onClearSticker]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        e.stopPropagation();
        const delta = e.deltaY < 0 ? 0.08 : -0.08;
        setZoomLevel((prev) =>
          Math.min(2.0, Math.max(0.4, Number((prev + delta).toFixed(2)))),
        );
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      const isInputActive =
        activeEl instanceof HTMLInputElement || activeEl instanceof HTMLTextAreaElement;

      if (e.ctrlKey || e.metaKey) {
        if (e.key === "=" || e.key === "+") {
          e.preventDefault();
          setZoomLevel((prev) => Math.min(2.0, Number((prev + 0.1).toFixed(2))));
          return;
        }
        if (e.key === "-" || e.key === "_") {
          e.preventDefault();
          setZoomLevel((prev) => Math.max(0.4, Number((prev - 0.1).toFixed(2))));
          return;
        }
        if (e.key === "0") {
          e.preventDefault();
          setZoomLevel(1);
          setPanOffset({ x: 0, y: 0 });
          return;
        }
      }

      if (isInputActive) {
        if (e.key === "Escape") {
          (activeEl as HTMLElement).blur();
        }
        return;
      }

      if (e.code === "Space" && !e.repeat) {
        e.preventDefault();
        setIsSpaceHeld(true);
        return;
      }

      if (e.key === "v" || e.key === "V") {
        e.preventDefault();
        setIsHandToolActive(false);
        toast.info("선택 도구로 전환되었습니다 (V)");
        return;
      }

      if (e.key === "h" || e.key === "H") {
        e.preventDefault();
        setIsHandToolActive((prev) => {
          const next = !prev;
          toast.info(next ? "잡기 도구로 전환되었습니다 (H)" : "선택 도구로 전환되었습니다 (V)");
          return next;
        });
        return;
      }

      if (e.key === "n" || e.key === "N" || e.key === "s" || e.key === "S") {
        e.preventDefault();
        callbacksRef.current.onAddSticky({
          panOffset: panOffsetRef.current,
          zoomLevel: zoomLevelRef.current,
        });
        return;
      }

      if (e.key === "m" || e.key === "M") {
        e.preventDefault();
        callbacksRef.current.onAddMeetingCard({
          panOffset: panOffsetRef.current,
          zoomLevel: zoomLevelRef.current,
        });
        return;
      }

      if (e.key === "Delete" || e.key === "Backspace") {
        const curSelected = selectedItemIdRef.current;
        if (curSelected) {
          e.preventDefault();
          callbacksRef.current.onDeleteItem(curSelected);
          setSelectedItemId(null);
        }
        return;
      }

      if (e.key === "Escape") {
        setSelectedItemId(null);
        setIsHandToolActive(false);
        setIsSpaceHeld(false);
        callbacksRef.current.onClearSticker();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        setIsSpaceHeld(false);
      }
    };

    window.addEventListener("wheel", onWheel, { passive: false, capture: true });
    window.addEventListener("keydown", onKeyDown, { capture: true });
    window.addEventListener("keyup", onKeyUp, { capture: true });
    return () => {
      window.removeEventListener("wheel", onWheel, { capture: true });
      window.removeEventListener("keydown", onKeyDown, { capture: true });
      window.removeEventListener("keyup", onKeyUp, { capture: true });
    };
  }, [enabled]);

  const handleMouseDownCanvas = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0) return;
      setSelectedItemId(null);
      setIsPanning(true);
      panStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        initialPanX: panOffset.x,
        initialPanY: panOffset.y,
      };
    },
    [panOffset.x, panOffset.y],
  );

  const handleTouchStartCanvas = useCallback(
    (e: React.TouchEvent) => {
      if (e.touches.length === 1) {
        setSelectedItemId(null);
        setIsPanning(true);
        panStartRef.current = {
          x: e.touches[0].clientX,
          y: e.touches[0].clientY,
          initialPanX: panOffset.x,
          initialPanY: panOffset.y,
        };
        pinchDistRef.current = null;
      } else if (e.touches.length === 2) {
        setIsPanning(false);
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        pinchDistRef.current = Math.hypot(dx, dy);
      }
    },
    [panOffset.x, panOffset.y],
  );

  const handleMouseDownItem = useCallback(
    (e: React.MouseEvent, item: CanvasItemData) => {
      if ((e.target as HTMLElement).closest("button, textarea, input, select, a")) {
        return;
      }

      if (isHandToolActive || isSpaceHeld) {
        handleMouseDownCanvas(e);
        return;
      }

      if (typeof window !== "undefined") {
        window.getSelection()?.removeAllRanges();
      }
      setSelectedItemId(item._id);
      setDraggingItemId(item._id);
      dragOffsetRef.current = {
        x: (e.clientX - panOffset.x) / zoomLevel - item.x,
        y: (e.clientY - panOffset.y) / zoomLevel - item.y,
      };
    },
    [isHandToolActive, isSpaceHeld, handleMouseDownCanvas, panOffset.x, panOffset.y, zoomLevel],
  );

  const handleTouchStartItem = useCallback(
    (e: React.TouchEvent, item: CanvasItemData) => {
      if ((e.target as HTMLElement).closest("button, textarea, input, select, a")) {
        return;
      }
      if (e.touches.length !== 1) return;

      if (isHandToolActive) {
        handleTouchStartCanvas(e);
        return;
      }

      setSelectedItemId(item._id);
      setDraggingItemId(item._id);
      const touch = e.touches[0];
      dragOffsetRef.current = {
        x: (touch.clientX - panOffset.x) / zoomLevel - item.x,
        y: (touch.clientY - panOffset.y) / zoomLevel - item.y,
      };
    },
    [isHandToolActive, handleTouchStartCanvas, panOffset.x, panOffset.y, zoomLevel],
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (draggingItemId) {
        const clientX = e.clientX;
        const clientY = e.clientY;
        const currentDragId = draggingItemId;

        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        rafRef.current = requestAnimationFrame(() => {
          const newX = Math.round((clientX - panOffset.x) / zoomLevel - dragOffsetRef.current.x);
          const newY = Math.round((clientY - panOffset.y) / zoomLevel - dragOffsetRef.current.y);
          setItems((prev) =>
            prev.map((it) => (it._id === currentDragId ? { ...it, x: newX, y: newY } : it)),
          );
        });
        return;
      }

      if (isPanning) {
        const dx = e.clientX - panStartRef.current.x;
        const dy = e.clientY - panStartRef.current.y;
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        rafRef.current = requestAnimationFrame(() => {
          setPanOffset({
            x: panStartRef.current.initialPanX + dx,
            y: panStartRef.current.initialPanY + dy,
          });
        });
      }
    },
    [draggingItemId, isPanning, panOffset.x, panOffset.y, zoomLevel, setItems],
  );

  const handleTouchMoveCanvas = useCallback(
    (e: React.TouchEvent) => {
      if (draggingItemId && e.touches.length === 1) {
        const touch = e.touches[0];
        const touchX = touch.clientX;
        const touchY = touch.clientY;
        const currentDragId = draggingItemId;

        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        rafRef.current = requestAnimationFrame(() => {
          const newX = Math.round((touchX - panOffset.x) / zoomLevel - dragOffsetRef.current.x);
          const newY = Math.round((touchY - panOffset.y) / zoomLevel - dragOffsetRef.current.y);
          setItems((prev) =>
            prev.map((it) => (it._id === currentDragId ? { ...it, x: newX, y: newY } : it)),
          );
        });
        return;
      }

      if (isPanning && e.touches.length === 1) {
        const touch = e.touches[0];
        const dx = touch.clientX - panStartRef.current.x;
        const dy = touch.clientY - panStartRef.current.y;
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        rafRef.current = requestAnimationFrame(() => {
          setPanOffset({
            x: panStartRef.current.initialPanX + dx,
            y: panStartRef.current.initialPanY + dy,
          });
        });
      } else if (e.touches.length === 2 && pinchDistRef.current) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        const ratio = dist / pinchDistRef.current;
        if (Math.abs(ratio - 1) > 0.05) {
          setZoomLevel((z) =>
            Math.min(2.0, Math.max(0.4, Number((z * (ratio > 1 ? 1.05 : 0.95)).toFixed(2)))),
          );
          pinchDistRef.current = dist;
        }
      }
    },
    [draggingItemId, isPanning, panOffset.x, panOffset.y, zoomLevel, setItems],
  );

  const handleMouseUp = useCallback(async () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (isPanning) {
      setIsPanning(false);
    }
    if (!draggingItemId) return;
    const finishedId = draggingItemId;
    const target = itemsRef.current.find((it) => it._id === finishedId);
    setDraggingItemId(null);

    if (target) {
      await onPersistPosition(finishedId, target.x, target.y);
    }
  }, [isPanning, draggingItemId, onPersistPosition]);

  const handleTouchEndCanvas = useCallback(() => {
    handleMouseUp();
    pinchDistRef.current = null;
  }, [handleMouseUp]);

  const handleResetView = useCallback(() => {
    setPanOffset({ x: 0, y: 0 });
    setZoomLevel(1);
  }, []);

  const zoomIn = useCallback(() => {
    setZoomLevel((z) => Math.min(2.0, Number((z + 0.1).toFixed(2))));
  }, []);

  const zoomOut = useCallback(() => {
    setZoomLevel((z) => Math.max(0.4, Number((z - 0.1).toFixed(2))));
  }, []);

  const selectMoveTool = useCallback(() => {
    setIsHandToolActive(false);
    setIsSpaceHeld(false);
  }, []);

  const toggleHandTool = useCallback(() => {
    setIsHandToolActive((prev) => !prev);
  }, []);

  return {
    canvasRef,
    zoomLevel,
    panOffset,
    isPanning,
    isHandToolActive,
    isSpaceHeld,
    selectedItemId,
    setSelectedItemId,
    draggingItemId,
    handleMouseDownCanvas,
    handleTouchStartCanvas,
    handleMouseDownItem,
    handleTouchStartItem,
    handleMouseMove,
    handleTouchMoveCanvas,
    handleMouseUp,
    handleTouchEndCanvas,
    handleResetView,
    zoomIn,
    zoomOut,
    selectMoveTool,
    toggleHandTool,
  };
}
