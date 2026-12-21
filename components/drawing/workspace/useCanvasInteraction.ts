"use client";

import { useState, useRef, useCallback, useEffect, RefObject, PointerEvent, TouchEvent } from "react";
import { BgPattern, DrawElement, DrawTool, Point } from "../types";
import {
  CANVAS_DARK_BG,
  CANVAS_LIGHT_BG,
  MAX_ZOOM,
  MIN_ZOOM,
  renderDrawingCanvas,
} from "./canvasRenderer";

export interface TextModalState {
  isOpen: boolean;
  x: number;
  y: number;
  text: string;
  fontSize: number;
}

interface UseCanvasInteractionOptions {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  containerRef: RefObject<HTMLDivElement | null>;
  tool: DrawTool;
  color: string;
  strokeWidth: number;
  isFilled: boolean;
  bgPattern: BgPattern;
  elements: DrawElement[];
  commitElement: (el: DrawElement) => void;
}

export function useCanvasInteraction({
  canvasRef,
  containerRef,
  tool,
  color,
  strokeWidth,
  isFilled,
  bgPattern,
  elements,
  commitElement,
}: UseCanvasInteractionOptions) {
  const [isDrawing, setIsDrawing] = useState(false);
  const currentElementRef = useRef<DrawElement | null>(null);

  const [panOffset, setPanOffset] = useState<Point>({ x: 0, y: 0 });
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const isPanningRef = useRef(false);
  const panStartRef = useRef({ x: 0, y: 0, initialPanX: 0, initialPanY: 0 });
  const pinchDistRef = useRef<number | null>(null);

  const [textModal, setTextModal] = useState<TextModalState>({
    isOpen: false,
    x: 0,
    y: 0,
    text: "",
    fontSize: 20,
  });

  const renderCanvas = useCallback(() => {
    renderDrawingCanvas(
      canvasRef.current,
      bgPattern,
      elements,
      currentElementRef.current,
      panOffset,
      zoomLevel
    );
  }, [canvasRef, bgPattern, elements, panOffset, zoomLevel]);

  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    canvas.width = Math.floor(rect.width * dpr);
    canvas.height = Math.floor(rect.height * dpr);
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;

    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.scale(dpr, dpr);
    }
    renderCanvas();
  }, [canvasRef, containerRef, renderCanvas]);

  useEffect(() => {
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    return () => window.removeEventListener("resize", resizeCanvas);
  }, [resizeCanvas]);

  useEffect(() => {
    renderCanvas();
  }, [renderCanvas]);

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    window.getSelection()?.removeAllRanges();

    const canvas = canvasRef.current;
    if (!canvas) return;

    if (tool === "hand") {
      isPanningRef.current = true;
      panStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        initialPanX: panOffset.x,
        initialPanY: panOffset.y,
      };
      canvas.setPointerCapture(e.pointerId);
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const x = Math.round((e.clientX - rect.left - panOffset.x) / zoomLevel);
    const y = Math.round((e.clientY - rect.top - panOffset.y) / zoomLevel);

    if (tool === "text") {
      setTextModal({
        isOpen: true,
        x,
        y,
        text: "",
        fontSize: strokeWidth * 4 + 12,
      });
      return;
    }

    setIsDrawing(true);
    canvas.setPointerCapture(e.pointerId);

    const newId = `elem_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    if (tool === "pen" || tool === "highlighter" || tool === "eraser") {
      currentElementRef.current = {
        id: newId,
        type: tool,
        points: [{ x, y }],
        color:
          tool === "eraser" ? (bgPattern === "dark" ? CANVAS_DARK_BG : CANVAS_LIGHT_BG) : color,
        strokeWidth,
        opacity: tool === "highlighter" ? 0.4 : 1,
      };
    } else {
      currentElementRef.current = {
        id: newId,
        type: tool,
        startPoint: { x, y },
        endPoint: { x, y },
        color,
        strokeWidth,
        opacity: 1,
        filled: isFilled,
      };
    }

    renderCanvas();
  };

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (isPanningRef.current) {
      const dx = e.clientX - panStartRef.current.x;
      const dy = e.clientY - panStartRef.current.y;
      setPanOffset({
        x: panStartRef.current.initialPanX + dx,
        y: panStartRef.current.initialPanY + dy,
      });
      return;
    }

    if (!isDrawing || !currentElementRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = Math.round((e.clientX - rect.left - panOffset.x) / zoomLevel);
    const y = Math.round((e.clientY - rect.top - panOffset.y) / zoomLevel);

    const el = currentElementRef.current;
    if (el.type === "pen" || el.type === "highlighter" || el.type === "eraser") {
      if (el.points) {
        el.points.push({ x, y });
      }
    } else {
      el.endPoint = { x, y };
    }

    renderCanvas();
  };

  const handlePointerUp = (e: PointerEvent<HTMLCanvasElement>) => {
    if (isPanningRef.current) {
      isPanningRef.current = false;
      const canvas = canvasRef.current;
      if (canvas && canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
      return;
    }

    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (canvas && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }

    if (currentElementRef.current) {
      const finishedEl = { ...currentElementRef.current };
      currentElementRef.current = null;
      commitElement(finishedEl);
    }
  };

  const handleTouchStart = (e: TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 2) {
      setIsDrawing(false);
      currentElementRef.current = null;
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchDistRef.current = Math.hypot(dx, dy);
      panStartRef.current = {
        x: (e.touches[0].clientX + e.touches[1].clientX) / 2,
        y: (e.touches[0].clientY + e.touches[1].clientY) / 2,
        initialPanX: panOffset.x,
        initialPanY: panOffset.y,
      };
    }
  };

  const handleTouchMove = (e: TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 2 && pinchDistRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const ratio = dist / pinchDistRef.current;
      if (Math.abs(ratio - 1) > 0.04) {
        setZoomLevel((z) =>
          Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number((z * (ratio > 1 ? 1.04 : 0.96)).toFixed(2))))
        );
        pinchDistRef.current = dist;
      }
      const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
      const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
      setPanOffset({
        x: panStartRef.current.initialPanX + (midX - panStartRef.current.x),
        y: panStartRef.current.initialPanY + (midY - panStartRef.current.y),
      });
    }
  };

  const handleTouchEnd = (e: TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length < 2) {
      pinchDistRef.current = null;
    }
  };

  const handleConfirmText = () => {
    if (!textModal.text.trim()) {
      setTextModal((prev) => ({ ...prev, isOpen: false }));
      return;
    }

    const newEl: DrawElement = {
      id: `elem_txt_${Date.now()}`,
      type: "text",
      startPoint: { x: textModal.x, y: textModal.y },
      text: textModal.text,
      fontSize: textModal.fontSize,
      color,
      strokeWidth: 1,
      opacity: 1,
    };

    commitElement(newEl);
    setTextModal((prev) => ({ ...prev, isOpen: false, text: "" }));
  };

  const handleZoomIn = useCallback(() => {
    setZoomLevel((z) => Math.min(MAX_ZOOM, Number((z + 0.1).toFixed(1))));
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoomLevel((z) => Math.max(MIN_ZOOM, Number((z - 0.1).toFixed(1))));
  }, []);

  const handleResetView = useCallback(() => {
    setPanOffset({ x: 0, y: 0 });
    setZoomLevel(1);
  }, []);

  return {
    isDrawing,
    panOffset,
    setPanOffset,
    zoomLevel,
    setZoomLevel,
    textModal,
    setTextModal,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
    handleConfirmText,
    handleZoomIn,
    handleZoomOut,
    handleResetView,
  };
}
