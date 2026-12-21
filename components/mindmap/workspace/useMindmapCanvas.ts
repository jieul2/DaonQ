"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SaveStatus } from "@/components/common/SaveStatusIndicator";
import { toast } from "@/lib/toast";
import {
  COLOR_KEYS,
  ContextMenuState,
  MindmapItem,
  MindmapNode,
  PanOffset,
} from "./types";
import { useMindmapPointer } from "./useMindmapPointer";
import { useMindmapShortcuts } from "./useMindmapShortcuts";
import {
  collectDescendantIds,
  computeAutoLayoutNodes,
  formatSavedTime,
  generateNodeId,
} from "./utils";

interface UseMindmapCanvasOptions {
  initialMapId: string;
  initialTitle: string;
  initialNodes: MindmapNode[];
  userEmail?: string | null;
  onMapCreated: (createdId: string, item: MindmapItem) => void;
  onMapUpdated: (updatedId: string, nodes: MindmapNode[], title: string) => void;
}

const CLOSED_MENU: ContextMenuState = {
  visible: false,
  x: 0,
  y: 0,
  targetNodeId: null,
};

export function useMindmapCanvas({
  initialMapId,
  initialTitle,
  initialNodes,
  userEmail,
  onMapCreated,
  onMapUpdated,
}: UseMindmapCanvasOptions) {
  const [activeMapId, setActiveMapId] = useState(initialMapId);
  const [nodes, setNodes] = useState<MindmapNode[]>(initialNodes);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [savedTimeStr, setSavedTimeStr] = useState(() => formatSavedTime());
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [panOffset, setPanOffset] = useState<PanOffset>({ x: 0, y: 0 });
  const [isHandToolActive, setIsHandToolActive] = useState(false);
  const [isSpaceHeld, setIsSpaceHeld] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");
  const [contextMenu, setContextMenu] = useState<ContextMenuState>(CLOSED_MENU);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const nodesRef = useRef<MindmapNode[]>(initialNodes);
  const selectedNodeIdRef = useRef<string | null>(null);

  useEffect(() => {
    nodesRef.current = nodes;
  }, [nodes]);

  useEffect(() => {
    selectedNodeIdRef.current = selectedNodeId;
  }, [selectedNodeId]);

  const closeContextMenu = useCallback(() => {
    setContextMenu(CLOSED_MENU);
  }, []);

  const saveToServer = useCallback(
    async (currentNodes: MindmapNode[], title: string, mapId: string) => {
      if (!userEmail) return;
      setSaveStatus("saving");
      try {
        const root = currentNodes.find((n) => n.isRoot) || currentNodes[0];
        const branches = currentNodes.filter((n) => !n.isRoot).map((n) => n.label);
        const payload = {
          id: mapId,
          _id: mapId,
          title: title || "마인드맵",
          rootNode: root ? root.label : title,
          nodeCount: currentNodes.length,
          branches,
          nodes: currentNodes,
        };

        const res = await fetch("/api/mindmap", {
          method: mapId ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (res.ok) {
          const resData = await res.json();
          const createdId = resData.data?._id;
          if (createdId && !mapId) {
            setActiveMapId(createdId);
            onMapCreated(createdId, {
              id: createdId,
              _id: createdId,
              title: payload.title,
              rootNode: payload.rootNode,
              nodeCount: currentNodes.length,
              branches,
              nodes: currentNodes,
              lastEdited: new Date().toISOString().slice(0, 10),
            });
          } else if (mapId) {
            onMapUpdated(mapId, currentNodes, payload.title);
          }
          setSavedTimeStr(formatSavedTime());
          setSaveStatus("saved");
        } else {
          setSaveStatus("error");
        }
      } catch {
        setSaveStatus("error");
      }
    },
    [userEmail, onMapCreated, onMapUpdated]
  );

  const commitNodes = useCallback(
    (nextNodes: MindmapNode[]) => {
      nodesRef.current = nextNodes;
      setNodes(nextNodes);
      saveToServer(nextNodes, initialTitle, activeMapId);
    },
    [saveToServer, initialTitle, activeMapId]
  );

  const handleCommitDrag = useCallback(
    (latestNodes: MindmapNode[]) => {
      saveToServer(latestNodes, initialTitle, activeMapId);
    },
    [saveToServer, initialTitle, activeMapId]
  );

  const handleAddChildNode = useCallback(
    (parentNodeId: string) => {
      const currentNodes = nodesRef.current;
      const parent = currentNodes.find((n) => n.id === parentNodeId);
      if (!parent) return;

      const childCount = currentNodes.filter((n) => n.parentId === parentNodeId).length;
      const angle = (childCount * 60 * Math.PI) / 180;
      const childPalette = ["emerald", "amber", "rose", "violet", "primary"];

      const newNode: MindmapNode = {
        id: generateNodeId("node", currentNodes.length),
        label: "새 아이디어 노드",
        x: Math.round(parent.x + 180 * Math.cos(angle)),
        y: Math.round(parent.y + 120 * Math.sin(angle)),
        parentId: parentNodeId,
        color: childPalette[childCount % childPalette.length],
      };

      commitNodes([...currentNodes, newNode]);
      closeContextMenu();
      toast.success("하위 노드가 추가되었습니다.");
    },
    [commitNodes, closeContextMenu]
  );

  const handleAddRootNode = useCallback(
    (clickX?: number, clickY?: number) => {
      const currentNodes = nodesRef.current;
      let spawnX = 450;
      let spawnY = 300;
      if (clickX !== undefined && clickY !== undefined && canvasRef.current) {
        const rect = canvasRef.current.getBoundingClientRect();
        spawnX = Math.round((clickX - rect.left - panOffset.x) / zoomLevel);
        spawnY = Math.round((clickY - rect.top - panOffset.y) / zoomLevel);
      } else if (canvasRef.current) {
        const rect = canvasRef.current.getBoundingClientRect();
        spawnX = Math.round((rect.width / 2 - panOffset.x) / zoomLevel);
        spawnY = Math.round((rect.height / 2 - panOffset.y) / zoomLevel);
      }

      const newNode: MindmapNode = {
        id: generateNodeId("root", currentNodes.length),
        label: "새 중심 주제",
        x: spawnX,
        y: spawnY,
        isRoot: true,
        color: "primary",
      };

      commitNodes([...currentNodes, newNode]);
      closeContextMenu();
      toast.success("새 중심 노드가 생성되었습니다.");
    },
    [panOffset.x, panOffset.y, zoomLevel, commitNodes, closeContextMenu]
  );

  const handleAutoLayout = useCallback(() => {
    const currentNodes = nodesRef.current;
    if (currentNodes.length === 0) return;

    commitNodes(computeAutoLayoutNodes(currentNodes));
    setPanOffset({ x: 0, y: 0 });
    setZoomLevel(1);
    closeContextMenu();
    toast.success("마인드맵이 트리 계층 구조로 자동 정렬되었습니다.");
  }, [commitNodes, closeContextMenu]);

  const handleDeleteNode = useCallback(
    (nodeId: string) => {
      const currentNodes = nodesRef.current;
      const idsToDelete = collectDescendantIds(currentNodes, nodeId);
      commitNodes(currentNodes.filter((n) => !idsToDelete.has(n.id)));
      closeContextMenu();
      toast.info("노드가 삭제되었습니다.");
    },
    [commitNodes, closeContextMenu]
  );

  const handleChangeNodeColor = useCallback(
    (nodeId: string, color: string) => {
      commitNodes(nodesRef.current.map((n) => (n.id === nodeId ? { ...n, color } : n)));
      closeContextMenu();
    },
    [commitNodes, closeContextMenu]
  );

  const handleCycleNodeColor = useCallback(
    (nodeId: string) => {
      const node = nodesRef.current.find((n) => n.id === nodeId);
      if (!node) return;
      const currentIdx = COLOR_KEYS.indexOf(
        (node.color || "primary") as (typeof COLOR_KEYS)[number]
      );
      handleChangeNodeColor(nodeId, COLOR_KEYS[(currentIdx + 1) % COLOR_KEYS.length]);
    },
    [handleChangeNodeColor]
  );

  const startEditingNode = useCallback(
    (node: MindmapNode) => {
      setEditingNodeId(node.id);
      setEditingText(node.label);
      closeContextMenu();
    },
    [closeContextMenu]
  );

  const handleFinishEditing = useCallback(() => {
    if (!editingNodeId) return;
    const trimmed = editingText.trim();
    commitNodes(
      nodesRef.current.map((n) =>
        n.id === editingNodeId ? { ...n, label: trimmed || n.label } : n
      )
    );
    setEditingNodeId(null);
  }, [editingNodeId, editingText, commitNodes]);

  const handleResetView = useCallback(() => {
    setPanOffset({ x: 0, y: 0 });
    setZoomLevel(1);
  }, []);

  const handleZoomIn = useCallback(() => {
    setZoomLevel((z) => Math.min(2.0, Number((z + 0.1).toFixed(1))));
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoomLevel((z) => Math.max(0.4, Number((z - 0.1).toFixed(1))));
  }, []);

  const handleResetZoomOnly = useCallback(() => {
    setZoomLevel(1);
    closeContextMenu();
  }, [closeContextMenu]);

  const handleContextMenuNode = useCallback((e: React.MouseEvent, nodeId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({ visible: true, x: e.clientX, y: e.clientY, targetNodeId: nodeId });
  }, []);

  const handleContextMenuCanvas = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setContextMenu({ visible: true, x: e.clientX, y: e.clientY, targetNodeId: null });
  }, []);

  useMindmapShortcuts({
    nodesRef,
    selectedNodeIdRef,
    setZoomLevel,
    setPanOffset,
    setIsHandToolActive,
    setIsSpaceHeld,
    setSelectedNodeId,
    setEditingNodeId,
    closeContextMenu,
    onAddChildNode: handleAddChildNode,
    onCycleNodeColor: handleCycleNodeColor,
    onDeleteNode: handleDeleteNode,
    onStartEditingNode: startEditingNode,
  });

  const pointer = useMindmapPointer({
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
    onCommitDrag: handleCommitDrag,
  });

  return {
    activeMapId,
    canvasRef,
    nodes,
    saveStatus,
    savedTimeStr,
    zoomLevel,
    panOffset,
    isHandToolActive,
    isSpaceHeld,
    selectedNodeId,
    editingNodeId,
    editingText,
    contextMenu,
    setSelectedNodeId,
    setEditingText,
    setEditingNodeId,
    setIsHandToolActive,
    setIsSpaceHeld,
    closeContextMenu,
    handleZoomIn,
    handleZoomOut,
    handleResetView,
    handleResetZoomOnly,
    handleAddChildNode,
    handleAddRootNode,
    handleAutoLayout,
    handleDeleteNode,
    handleChangeNodeColor,
    handleCycleNodeColor,
    startEditingNode,
    handleFinishEditing,
    handleContextMenuNode,
    handleContextMenuCanvas,
    ...pointer,
  };
}
