"use client";

import React, { useEffect, useRef, useState } from "react";
import { Eraser, PenTool, RotateCcw } from "lucide-react";

interface HandwritingPadProps {
  onChangeDataUrl: (dataUrl: string | null) => void;
  disabled?: boolean;
  height?: number;
}

/**
 * 아이패드/태블릿/마우스 겸용 인라인 손글씨 입력 패드 (OCR 판독용 고대비 흰 배경 출력)
 */
export function HandwritingPad({
  onChangeDataUrl,
  disabled = false,
  height = 84,
}: HandwritingPadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const hasInkRef = useRef(false);
  const [tool, setTool] = useState<"pen" | "eraser">("pen");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(220, Math.floor(rect.width || 300));
    canvas.width = w * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, height);
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(8, height - 18);
    ctx.lineTo(w - 8, height - 18);
    ctx.stroke();
    ctx.setLineDash([]);
  }, [height]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled) return;
    window.getSelection()?.removeAllRanges();
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    drawingRef.current = true;
    canvas.setPointerCapture(e.pointerId);
    const pt = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.strokeStyle = tool === "eraser" ? "#ffffff" : "#0f172a";
    ctx.lineWidth = tool === "eraser" ? 16 : e.pointerType === "pen" ? 2.8 : 3.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineTo(pt.x + 0.1, pt.y + 0.1);
    ctx.stroke();
    if (tool === "pen") hasInkRef.current = true;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || disabled) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const pt = getPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const canvas = canvasRef.current;
    if (canvas && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
    if (canvas && hasInkRef.current) {
      onChangeDataUrl(canvas.toDataURL("image/png"));
    }
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.width / dpr;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, height);
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(8, height - 18);
    ctx.lineTo(w - 8, height - 18);
    ctx.stroke();
    ctx.setLineDash([]);
    hasInkRef.current = false;
    onChangeDataUrl(null);
  };

  return (
    <div className="rounded-lg border border-outline-variant bg-white overflow-hidden">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ width: "100%", height: `${height}px`, touchAction: "none" }}
        className={`block ${disabled ? "opacity-60 cursor-default" : "cursor-crosshair"}`}
      />
      <div className="flex items-center justify-end gap-1 px-1.5 py-1 bg-surface-container-low border-t border-outline-variant">
        <button
          type="button"
          onClick={() => setTool("pen")}
          disabled={disabled}
          className={`p-1 rounded cursor-pointer ${
            tool === "pen" ? "bg-primary text-on-primary" : "text-on-surface-variant hover:text-on-surface"
          }`}
          title="펜"
        >
          <PenTool size={12} />
        </button>
        <button
          type="button"
          onClick={() => setTool("eraser")}
          disabled={disabled}
          className={`p-1 rounded cursor-pointer ${
            tool === "eraser" ? "bg-primary text-on-primary" : "text-on-surface-variant hover:text-on-surface"
          }`}
          title="지우개"
        >
          <Eraser size={12} />
        </button>
        <button
          type="button"
          onClick={handleClear}
          disabled={disabled}
          className="p-1 rounded text-on-surface-variant hover:text-destructive cursor-pointer"
          title="칸 지우기"
        >
          <RotateCcw size={12} />
        </button>
      </div>
    </div>
  );
}
