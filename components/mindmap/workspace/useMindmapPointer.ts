"use client";

import { useCallback, useRef, useState } from "react";
import { MindmapNode, PanOffset } from "./types";

interface UseMindmapPointerOptions {
  canvasRef: React.RefObject<HTMLDivElement | null>;
  nodesRef: React.RefObject<MindmapNode[]>;
  panOffset: PanOffset;
  zoomLevel: number;
  isHandToolActive: boolean;
  isSpaceHeld: boolean;
  setNodes: React.Dispatch<React.SetStateAction<MindmapNode[]>>;
  setPanOffset: React.Dispatch<React.SetStateAction<PanOffset>>;
  setZoomLevel: React.Dispatch<React.SetStateAction<number>>;
  setSelectedNodeId: React.Dispatch<React.SetStateAction<string | null>>;
  onCommitDrag: (latestNodes: MindmapNode[]) => void;
}

export function useMindmapPointer({
  canvasRef,
  nodesRef,
  panOffset,
  zoomLevel,
  isHandToolActive,
  isSpaceHeld,
  setNodes,
  setPanOffset,
  setZoomLevel,
  setSelectedNodeId,
  onCommitDrag,
}: UseMindmapPointerOptions) {
  const [isPanning, setIsPanning] = useState(false);
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);

  const canvasRectRef = useRef<DOMRect | null>(null);
  const rafRef = useRef<number | null>(null);
  const panStartRef = useRef({ x: 0, y: 0, initialPanX: 0, initialPanY: 0 });
  const pinchDistRef = useRef<number | null>(null);
  const dragOffsetRef = useRef({ x: 0, y: 0 });

  const handleMouseDownCanvas = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0) return;
      canvasRectRef.current = canvasRef.current?.getBoundingClientRect() || null;
      setSelectedNodeId(null);
      setIsPanning(true);
      panStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        initialPanX: panOffset.x,
        initialPanY: panOffset.y,
      };
    },
    [canvasRef, panOffset.x, panOffset.y, setSelectedNodeId]
  );

  const handleTouchStartCanvas = useCallback(
    (e: React.TouchEvent) => {
      canvasRectRef.current = canvasRef.current?.getBoundingClientRect() || null;
      if (e.touches.length === 1) {
        setSelectedNodeId(null);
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
    [canvasRef, panOffset.x, panOffset.y, setSelectedNodeId]
  );

  const beginNodeDrag = useCallback(
    (clientX: number, clientY: number, nodeId: string) => {
      const targetNode = nodesRef.current.find((n) => n.id === nodeId);
      if (!targetNode || !canvasRef.current) return;

      canvasRectRef.current = canvasRef.current.getBoundingClientRect();
      setSelectedNodeId(nodeId);
      const rect = canvasRectRef.current;
      const worldX = (clientX - rect.left - panOffset.x) / zoomLevel;
      const worldY = (clientY - rect.top - panOffset.y) / zoomLevel;

      dragOffsetRef.current = { x: worldX - targetNode.x, y: worldY - targetNode.y };
      setDraggingNodeId(nodeId);
    },
    [canvasRef, nodesRef, panOffset.x, panOffset.y, zoomLevel, setSelectedNodeId]
  );

  const handleMouseDownNode = useCallback(
    (e: React.MouseEvent, nodeId: string) => {
      e.stopPropagation();
      if (e.button !== 0) return;

      if (isHandToolActive || isSpaceHeld) {
        handleMouseDownCanvas(e);
        return;
      }

      if (typeof window !== "undefined") {
        window.getSelection()?.removeAllRanges();
      }
      beginNodeDrag(e.clientX, e.clientY, nodeId);
    },
    [isHandToolActive, isSpaceHeld, handleMouseDownCanvas, beginNodeDrag]
  );

  const handleTouchStartNode = useCallback(
    (e: React.TouchEvent, nodeId: string) => {
      e.stopPropagation();
      if (e.touches.length !== 1) return;
      if (isHandToolActive) {
        handleTouchStartCanvas(e);
        return;
      }
      beginNodeDrag(e.touches[0].clientX, e.touches[0].clientY, nodeId);
    },
    [isHandToolActive, handleTouchStartCanvas, beginNodeDrag]
  );

  const moveDraggedNode = useCallback(
    (clientX: number, clientY: number) => {
      const rect = canvasRectRef.current || canvasRef.current?.getBoundingClientRect();
      if (!rect || !draggingNodeId) return;

      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        const worldX = (clientX - rect.left - panOffset.x) / zoomLevel;
        const worldY = (clientY - rect.top - panOffset.y) / zoomLevel;
        const newX = Math.round(worldX - dragOffsetRef.current.x);
        const newY = Math.round(worldY - dragOffsetRef.current.y);
        const updated = nodesRef.current.map((n) =>
          n.id === draggingNodeId ? { ...n, x: newX, y: newY } : n
        );
        nodesRef.current = updated;
        setNodes(updated);
      });
    },
    [canvasRef, nodesRef, draggingNodeId, panOffset.x, panOffset.y, zoomLevel, setNodes]
  );

  const panToPointer = useCallback(
    (clientX: number, clientY: number) => {
      const dx = clientX - panStartRef.current.x;
      const dy = clientY - panStartRef.current.y;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        setPanOffset({
          x: panStartRef.current.initialPanX + dx,
          y: panStartRef.current.initialPanY + dy,
        });
      });
    },
    [setPanOffset]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (draggingNodeId) {
        moveDraggedNode(e.clientX, e.clientY);
      } else if (isPanning) {
        panToPointer(e.clientX, e.clientY);
      }
    },
    [draggingNodeId, isPanning, moveDraggedNode, panToPointer]
  );

  const handleTouchMoveCanvas = useCallback(
    (e: React.TouchEvent) => {
      if (draggingNodeId) {
        if (e.touches.length === 1) {
          moveDraggedNode(e.touches[0].clientX, e.touches[0].clientY);
        }
        return;
      }

      if (isPanning && e.touches.length === 1) {
        panToPointer(e.touches[0].clientX, e.touches[0].clientY);
      } else if (e.touches.length === 2 && pinchDistRef.current) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        const ratio = dist / pinchDistRef.current;
        if (Math.abs(ratio - 1) > 0.05) {
          setZoomLevel((z) =>
            Math.min(2.0, Math.max(0.4, Number((z * (ratio > 1 ? 1.05 : 0.95)).toFixed(2))))
          );
          pinchDistRef.current = dist;
        }
      }
    },
    [draggingNodeId, isPanning, moveDraggedNode, panToPointer, setZoomLevel]
  );

  const finalizePointer = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (draggingNodeId) {
      setDraggingNodeId(null);
      onCommitDrag(nodesRef.current);
    }
    if (isPanning) {
      setIsPanning(false);
    }
    pinchDistRef.current = null;
  }, [draggingNodeId, isPanning, nodesRef, onCommitDrag]);

  return {
    isPanning,
    draggingNodeId,
    handleMouseDownCanvas,
    handleMouseDownNode,
    handleMouseMove,
    handleTouchStartCanvas,
    handleTouchStartNode,
    handleTouchMoveCanvas,
    finalizePointer,
  };
}
