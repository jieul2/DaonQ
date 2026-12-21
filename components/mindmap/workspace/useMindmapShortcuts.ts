"use client";

import { useEffect } from "react";
import { toast } from "@/lib/toast";
import { MindmapNode, PanOffset } from "./types";

interface UseMindmapShortcutsOptions {
  nodesRef: React.RefObject<MindmapNode[]>;
  selectedNodeIdRef: React.RefObject<string | null>;
  setZoomLevel: React.Dispatch<React.SetStateAction<number>>;
  setPanOffset: React.Dispatch<React.SetStateAction<PanOffset>>;
  setIsHandToolActive: React.Dispatch<React.SetStateAction<boolean>>;
  setIsSpaceHeld: React.Dispatch<React.SetStateAction<boolean>>;
  setSelectedNodeId: React.Dispatch<React.SetStateAction<string | null>>;
  setEditingNodeId: React.Dispatch<React.SetStateAction<string | null>>;
  closeContextMenu: () => void;
  onAddChildNode: (parentNodeId: string) => void;
  onCycleNodeColor: (nodeId: string) => void;
  onDeleteNode: (nodeId: string) => void;
  onStartEditingNode: (node: MindmapNode) => void;
}

export function useMindmapShortcuts({
  nodesRef,
  selectedNodeIdRef,
  setZoomLevel,
  setPanOffset,
  setIsHandToolActive,
  setIsSpaceHeld,
  setSelectedNodeId,
  setEditingNodeId,
  closeContextMenu,
  onAddChildNode,
  onCycleNodeColor,
  onDeleteNode,
  onStartEditingNode,
}: UseMindmapShortcutsOptions) {
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        e.stopPropagation();
        const delta = e.deltaY < 0 ? 0.08 : -0.08;
        setZoomLevel((prev) =>
          Math.min(2.0, Math.max(0.4, Number((prev + delta).toFixed(2))))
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
          setEditingNodeId(null);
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

      if (e.key === "Escape") {
        setIsHandToolActive(false);
        setIsSpaceHeld(false);
        setSelectedNodeId(null);
        setEditingNodeId(null);
        closeContextMenu();
        return;
      }

      const curSelected = selectedNodeIdRef.current;
      if (!curSelected) return;

      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        onDeleteNode(curSelected);
        setSelectedNodeId(null);
      } else if (e.key === "Tab") {
        e.preventDefault();
        onAddChildNode(curSelected);
      } else if (e.key === "Enter") {
        e.preventDefault();
        const target = nodesRef.current.find((n) => n.id === curSelected);
        if (target) onStartEditingNode(target);
      } else if (e.key === "c" || e.key === "C") {
        e.preventDefault();
        onCycleNodeColor(curSelected);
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
  }, [
    nodesRef,
    selectedNodeIdRef,
    setZoomLevel,
    setPanOffset,
    setIsHandToolActive,
    setIsSpaceHeld,
    setSelectedNodeId,
    setEditingNodeId,
    closeContextMenu,
    onAddChildNode,
    onCycleNodeColor,
    onDeleteNode,
    onStartEditingNode,
  ]);
}
