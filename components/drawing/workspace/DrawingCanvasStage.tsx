"use client";

import { RefObject, PointerEvent, TouchEvent } from "react";
import { DrawTool } from "../types";

interface DrawingCanvasStageProps {
  containerRef: RefObject<HTMLDivElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  tool: DrawTool;
  isDrawing: boolean;
  mounted: boolean;
  elementCount: number;
  onPointerDown: (e: PointerEvent<HTMLCanvasElement>) => void;
  onPointerMove: (e: PointerEvent<HTMLCanvasElement>) => void;
  onPointerUp: (e: PointerEvent<HTMLCanvasElement>) => void;
  onTouchStart: (e: TouchEvent<HTMLCanvasElement>) => void;
  onTouchMove: (e: TouchEvent<HTMLCanvasElement>) => void;
  onTouchEnd: (e: TouchEvent<HTMLCanvasElement>) => void;
}

export function DrawingCanvasStage({
  containerRef,
  canvasRef,
  tool,
  isDrawing,
  mounted,
  elementCount,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onTouchStart,
  onTouchMove,
  onTouchEnd,
}: DrawingCanvasStageProps) {
  const cursorClass =
    tool === "hand"
      ? isDrawing
        ? "cursor-grabbing"
        : "cursor-grab"
      : tool === "text"
      ? "cursor-text"
      : "cursor-crosshair";

  return (
    <div
      ref={containerRef}
      className="w-full h-[calc(100vh-235px)] min-h-[580px] rounded-2xl border border-outline-variant overflow-hidden relative z-0 select-none bg-surface-container-lowest"
    >
      <canvas
        ref={canvasRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        className={`w-full h-full block ${cursorClass}`}
        style={{ touchAction: "none" }}
      />

      <div className="absolute left-3 bottom-3 hidden lg:flex items-center gap-2 bg-surface-container-lowest/85 backdrop-blur-xs border border-outline-variant/60 rounded-xl px-3 py-1.5 ui-badge text-on-surface-variant pointer-events-none">
        <span className="font-semibold text-on-surface">단축키:</span>
        <span>펜 P</span> · <span>지우개 E</span> · <span>직선 L</span> · <span>사각형 R</span> ·{" "}
        <span>원 C</span> · <span>텍스트 T</span> · <span>실행취소 Ctrl+Z</span>
      </div>

      <div className="absolute right-3 bottom-3 bg-surface-container-lowest/85 backdrop-blur-xs border border-outline-variant/60 rounded-xl px-2.5 py-1 ui-badge font-mono text-on-surface-variant pointer-events-none">
        오브젝트 {mounted ? elementCount : 0}개
      </div>
    </div>
  );
}
