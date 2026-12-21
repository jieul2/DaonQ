"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useContextMenu } from "@/lib/hooks/useContextMenu";
import { ErdTable, ErdField } from "../types";
import {
  ConnectingState,
  ConnectTarget,
  ErdContextTarget,
  getFieldAnchor,
} from "./geometry";

interface UseErdCanvasInteractionsParams {
  canvasContainerRef: React.RefObject<HTMLDivElement | null>;
  pan: { x: number; y: number };
  zoom: number;
  onPanChange: (pan: { x: number; y: number }) => void;
  onUpdateTablePos: (tableId: string, dx: number, dy: number) => void;
  onDragEnd: () => void;
  onConnectRelation?: (
    fromTableId: string,
    toTableId: string,
    fromFieldId?: string,
    toFieldId?: string
  ) => void;
}

export function useErdCanvasInteractions({
  canvasContainerRef,
  pan,
  zoom,
  onPanChange,
  onUpdateTablePos,
  onDragEnd,
  onConnectRelation,
}: UseErdCanvasInteractionsParams) {
  const [activeTypePicker, setActiveTypePicker] = useState<string | null>(null);
  const [customTypeInput, setCustomTypeInput] = useState("");

  const isDraggingCanvasRef = useRef(false);
  const dragStartRef = useRef({ x: 0, y: 0, initialPanX: 0, initialPanY: 0 });

  const [draggingTableId, setDraggingTableId] = useState<string | null>(null);
  const tableDragOffsetRef = useRef({ x: 0, y: 0 });
  const isTickingRef = useRef(false);
  const pendingDxRef = useRef(0);
  const pendingDyRef = useRef(0);

  const [hoveredTableId, setHoveredTableId] = useState<string | null>(null);
  const [hoveredRelId, setHoveredRelId] = useState<string | null>(null);

  const [connectingState, setConnectingState] =
    useState<ConnectingState | null>(null);
  const [connectingCursor, setConnectingCursor] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [connectTarget, setConnectTarget] = useState<ConnectTarget | null>(
    null
  );

  const { menuState, openContextMenu, closeContextMenu } =
    useContextMenu<ErdContextTarget>();

  // 외부 클릭 시 자료형 선택 팝오버 닫기
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (
        !target?.closest?.("[data-type-picker-trigger]") &&
        !target?.closest?.("[data-type-picker-popup]")
      ) {
        setActiveTypePicker(null);
      }
    };
    window.addEventListener("click", handleClickOutside);
    return () => window.removeEventListener("click", handleClickOutside);
  }, []);

  // 테이블 드래그 이동 (전역 윈도우 마우스 바인딩 & RAF 누적 최적화)
  useEffect(() => {
    if (!draggingTableId) return;

    const handleWindowMouseMove = (e: MouseEvent) => {
      const dx = (e.clientX - tableDragOffsetRef.current.x) / zoom;
      const dy = (e.clientY - tableDragOffsetRef.current.y) / zoom;
      tableDragOffsetRef.current = { x: e.clientX, y: e.clientY };

      pendingDxRef.current += dx;
      pendingDyRef.current += dy;

      if (!isTickingRef.current) {
        isTickingRef.current = true;
        requestAnimationFrame(() => {
          onUpdateTablePos(
            draggingTableId,
            pendingDxRef.current,
            pendingDyRef.current
          );
          pendingDxRef.current = 0;
          pendingDyRef.current = 0;
          isTickingRef.current = false;
        });
      }
    };

    const handleWindowMouseUp = () => {
      setDraggingTableId(null);
      isTickingRef.current = false;
      pendingDxRef.current = 0;
      pendingDyRef.current = 0;
      onDragEnd();
    };

    window.addEventListener("mousemove", handleWindowMouseMove);
    window.addEventListener("mouseup", handleWindowMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleWindowMouseMove);
      window.removeEventListener("mouseup", handleWindowMouseUp);
    };
  }, [draggingTableId, zoom, onUpdateTablePos, onDragEnd]);

  // 관계선 실시간 드래그 연결 (전역 마우스 바인딩)
  useEffect(() => {
    if (!connectingState) return;

    const handleWindowMouseMove = (e: MouseEvent) => {
      if (!canvasContainerRef.current) return;
      const rect = canvasContainerRef.current.getBoundingClientRect();
      const canvasMouseX = (e.clientX - rect.left - pan.x) / zoom;
      const canvasMouseY = (e.clientY - rect.top - pan.y) / zoom;
      setConnectingCursor({ x: canvasMouseX, y: canvasMouseY });
    };

    const handleWindowMouseUp = () => {
      if (
        connectTarget &&
        connectTarget.tableId !== connectingState.fromTableId
      ) {
        onConnectRelation?.(
          connectingState.fromTableId,
          connectTarget.tableId,
          connectingState.fromFieldId,
          connectTarget.fieldId
        );
      }
      setConnectingState(null);
      setConnectingCursor(null);
      setConnectTarget(null);
    };

    window.addEventListener("mousemove", handleWindowMouseMove);
    window.addEventListener("mouseup", handleWindowMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleWindowMouseMove);
      window.removeEventListener("mouseup", handleWindowMouseUp);
    };
  }, [
    canvasContainerRef,
    connectingState,
    connectTarget,
    pan.x,
    pan.y,
    zoom,
    onConnectRelation,
  ]);

  const handleCanvasMouseDown = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (e.button === 2) return;
      const target = e.target as Element | null;
      if (target?.closest?.("[data-table-card]")) return;
      if (target?.closest?.("button")) return;
      if (target?.closest?.("[data-connect-handle]")) return;

      closeContextMenu();
      setActiveTypePicker(null);
      isDraggingCanvasRef.current = true;
      dragStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        initialPanX: pan.x,
        initialPanY: pan.y,
      };
    },
    [closeContextMenu, pan.x, pan.y]
  );

  const handleCanvasMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!isDraggingCanvasRef.current) return;
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;
      onPanChange({
        x: dragStartRef.current.initialPanX + dx,
        y: dragStartRef.current.initialPanY + dy,
      });
    },
    [onPanChange]
  );

  const handleCanvasMouseUp = useCallback(() => {
    isDraggingCanvasRef.current = false;
  }, []);

  const handleStartDragTable = useCallback(
    (e: React.MouseEvent, tableId: string) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      closeContextMenu();
      setActiveTypePicker(null);
      setDraggingTableId(tableId);
      tableDragOffsetRef.current = { x: e.clientX, y: e.clientY };
    },
    [closeContextMenu]
  );

  const handleStartConnectField = useCallback(
    (e: React.MouseEvent, table: ErdTable, field: ErdField) => {
      e.stopPropagation();
      e.preventDefault();
      closeContextMenu();
      setActiveTypePicker(null);

      const anchor = getFieldAnchor(table, field.id, "right");
      setConnectingState({
        fromTableId: table.id,
        fromFieldId: field.id,
        fromFieldName: field.name,
        startX: anchor.x,
        startY: anchor.y,
      });

      if (canvasContainerRef.current) {
        const rect = canvasContainerRef.current.getBoundingClientRect();
        const canvasMouseX = (e.clientX - rect.left - pan.x) / zoom;
        const canvasMouseY = (e.clientY - rect.top - pan.y) / zoom;
        setConnectingCursor({ x: canvasMouseX, y: canvasMouseY });
      }
    },
    [canvasContainerRef, closeContextMenu, pan.x, pan.y, zoom]
  );

  const handleStartConnectTable = useCallback(
    (e: React.MouseEvent, table: ErdTable) => {
      const pk = table.fields.find((f) => f.isPrimaryKey) || table.fields[0];
      if (pk) {
        handleStartConnectField(e, table, pk);
      }
    },
    [handleStartConnectField]
  );

  const handleCanvasContextMenu = useCallback(
    (e: React.MouseEvent) => {
      openContextMenu(e, { type: "canvas" });
    },
    [openContextMenu]
  );

  const handleTableContextMenu = useCallback(
    (e: React.MouseEvent, table: ErdTable) => {
      openContextMenu(e, { type: "table", table });
    },
    [openContextMenu]
  );

  return {
    activeTypePicker,
    setActiveTypePicker,
    customTypeInput,
    setCustomTypeInput,
    hoveredTableId,
    setHoveredTableId,
    hoveredRelId,
    setHoveredRelId,
    connectingState,
    connectingCursor,
    connectTarget,
    setConnectTarget,
    menuState,
    closeContextMenu,
    handleCanvasMouseDown,
    handleCanvasMouseMove,
    handleCanvasMouseUp,
    handleStartDragTable,
    handleStartConnectField,
    handleStartConnectTable,
    handleCanvasContextMenu,
    handleTableContextMenu,
  };
}
