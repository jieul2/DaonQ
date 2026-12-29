"use client";

import React from "react";
import {
  Plus,
  Link2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  LayoutGrid,
  CornerDownRight,
  Spline,
} from "lucide-react";
import { LineStyle } from "./geometry";

interface ErdCanvasToolbarProps {
  lineStyle: LineStyle;
  onLineStyleChange: (style: LineStyle) => void;
  onAddTable: () => void;
  onAddRelation: () => void;
  onAutoLayout?: () => void;
  onResetView: () => void;
  onZoomChange: (updater: (z: number) => number) => void;
}

export function ErdCanvasToolbar({
  lineStyle,
  onLineStyleChange,
  onAddTable,
  onAddRelation,
  onAutoLayout,
  onResetView,
  onZoomChange,
}: ErdCanvasToolbarProps) {
  return (
    <div className="flex items-center justify-between gap-2 flex-wrap">
      <div className="flex items-center gap-1.5 flex-wrap">
        <button
          type="button"
          onClick={onAddTable}
          className="ui-button px-3 py-1.5 rounded-xl bg-primary text-on-primary hover:bg-primary/90 text-xs font-semibold flex items-center gap-1.5 shadow-xs cursor-pointer transition-[color,background-color,border-color,opacity,transform] active:scale-95"
        >
          <Plus size={14} />
          <span>테이블 추가</span>
        </button>

        <button
          type="button"
          onClick={onAddRelation}
          className="ui-button px-3 py-1.5 rounded-xl border border-outline-variant hover:bg-surface-container text-on-surface text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-[color,background-color,border-color,opacity,transform] active:scale-95"
          title="테이블 간 외래키(FK) 관계 생성"
        >
          <Link2 size={14} className="text-primary" />
          <span>관계 연결</span>
        </button>

        {onAutoLayout && (
          <button
            type="button"
            onClick={onAutoLayout}
            className="ui-button px-3 py-1.5 rounded-xl border border-outline-variant hover:bg-surface-container text-on-surface text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-[color,background-color,border-color,opacity,transform] active:scale-95"
            title="테이블 겹침을 방지하고 컬럼 크기에 맞춰 자동 정렬"
          >
            <LayoutGrid size={14} className="text-secondary" />
            <span>자동 정렬</span>
          </button>
        )}

        <div className="h-4 w-px bg-outline-variant mx-1" />

        {/* 직각선 vs 곡선 스타일 전환 토글 */}
        <div className="flex items-center bg-surface-container rounded-xl p-0.5 border border-outline-variant/60 text-xs font-medium">
          <button
            type="button"
            onClick={() => onLineStyleChange("orthogonal")}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg transition-[color,background-color,border-color,opacity,transform] cursor-pointer ${
              lineStyle === "orthogonal"
                ? "bg-surface-container-lowest text-primary font-bold shadow-xs"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
            title="직각선"
          >
            <CornerDownRight size={13} />
            <span>직각선</span>
          </button>
          <button
            type="button"
            onClick={() => onLineStyleChange("bezier")}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg transition-[color,background-color,border-color,opacity,transform] cursor-pointer ${
              lineStyle === "bezier"
                ? "bg-surface-container-lowest text-primary font-bold shadow-xs"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
            title="곡선"
          >
            <Spline size={13} />
            <span>곡선</span>
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onResetView}
          className="ui-button px-2.5 py-1.5 rounded-xl border border-outline-variant hover:bg-surface-container text-xs text-on-surface flex items-center gap-1 cursor-pointer"
          title="화면 위치 및 배율 초기화"
        >
          <RotateCcw size={13} />
          <span>화면 초기화</span>
        </button>

        <div className="h-4 w-px bg-outline-variant mx-0.5" />

        <button
          type="button"
          onClick={() =>
            onZoomChange((z) => Math.min(2.5, Number((z + 0.1).toFixed(2))))
          }
          className="p-1.5 rounded-lg border border-outline-variant hover:bg-surface-container text-on-surface-variant cursor-pointer"
          title="확대 (Ctrl+Wheel 위로)"
        >
          <ZoomIn size={15} />
        </button>
        <button
          type="button"
          onClick={() =>
            onZoomChange((z) => Math.max(0.3, Number((z - 0.1).toFixed(2))))
          }
          className="p-1.5 rounded-lg border border-outline-variant hover:bg-surface-container text-on-surface-variant cursor-pointer"
          title="축소 (Ctrl+Wheel 아래로)"
        >
          <ZoomOut size={15} />
        </button>
      </div>
    </div>
  );
}
