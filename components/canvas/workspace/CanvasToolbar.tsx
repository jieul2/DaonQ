"use client";

import {
  CheckSquare,
  Hand,
  LayoutGrid,
  Maximize2,
  Move,
  Plus,
  Smile,
  Trash2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { toast } from "@/lib/toast";
import { COLOR_PRESETS, STICKER_PALETTE } from "./types";

interface CanvasToolbarProps {
  selectedColor: string;
  onSelectColor: (color: string) => void;
  activeSticker: string | null;
  onSelectSticker: (sticker: string | null) => void;
  onAddSticky: () => void;
  onAddMeetingCard: () => void;
  onAutoLayout: () => void;
  isHandToolActive: boolean;
  isSpaceHeld: boolean;
  onSelectMoveTool: () => void;
  onToggleHandTool: () => void;
  zoomLevel: number;
  onZoomOut: () => void;
  onZoomIn: () => void;
  onResetView: () => void;
  onClearBoard: () => void;
}

export function CanvasToolbar({
  selectedColor,
  onSelectColor,
  activeSticker,
  onSelectSticker,
  onAddSticky,
  onAddMeetingCard,
  onAutoLayout,
  isHandToolActive,
  isSpaceHeld,
  onSelectMoveTool,
  onToggleHandTool,
  zoomLevel,
  onZoomOut,
  onZoomIn,
  onResetView,
  onClearBoard,
}: CanvasToolbarProps) {
  return (
    <div className="flex items-center justify-between gap-2 p-2 bg-surface-container-lowest border border-outline-variant rounded-lg overflow-x-auto no-scrollbar scrollbar-none flex-nowrap max-w-full">
      {/* 좌측 도구 버튼들 */}
      <div className="flex items-center gap-2 shrink-0">
        {/* 포스트잇 색상 선택 칩 */}
        <div className="flex items-center gap-1 bg-surface-container-low px-2 py-1 rounded-md border border-outline-variant shrink-0">
          {COLOR_PRESETS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onSelectColor(c.id)}
              className={`w-5 h-5 rounded-full transition-transform cursor-pointer shrink-0 ${c.chip} ${
                selectedColor === c.id ? "scale-125 ring-2 ring-primary" : "hover:scale-110"
              }`}
              title={`${c.name} 포스트잇`}
            />
          ))}
        </div>

        {/* 포스트잇 추가 버튼 */}
        <button
          type="button"
          onClick={onAddSticky}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary font-medium ui-button hover:opacity-90 transition-[color,background-color,border-color,opacity,transform] cursor-pointer shadow-xs shrink-0 whitespace-nowrap"
        >
          <Plus size={13} className="shrink-0" />
          <span>포스트잇 메모지</span>
        </button>

        {/* 회의 안건 카드 추가 */}
        <button
          type="button"
          onClick={onAddMeetingCard}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-container hover:bg-surface-container-high border border-outline-variant text-on-surface font-medium ui-button transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          <CheckSquare size={13} className="text-secondary shrink-0" />
          <span>회의 안건 카드</span>
        </button>

        <div className="h-4 w-px bg-outline-variant mx-1 shrink-0" />

        {/* 스티커 반응 도장 (기능성 스탬프 팔레트 유지) */}
        <div className="flex items-center gap-1 shrink-0">
          <span className="ui-caption text-on-surface-variant flex items-center gap-1 pr-1 font-semibold shrink-0">
            <Smile size={12} className="shrink-0" />
            스티커:
          </span>
          {STICKER_PALETTE.map((stk) => (
            <button
              key={stk}
              type="button"
              onClick={() => {
                if (activeSticker === stk) {
                  onSelectSticker(null);
                } else {
                  onSelectSticker(stk);
                  toast.info(`'${stk}' 스티커 도장이 선택되었습니다. 원하는 메모지를 클릭하세요.`);
                }
              }}
              className={`p-1 text-sm rounded hover:bg-surface-container transition-transform cursor-pointer shrink-0 ${
                activeSticker === stk ? "bg-primary/20 scale-125 ring-1 ring-primary" : ""
              }`}
              title={`${stk} 도장 선택`}
            >
              {stk}
            </button>
          ))}
        </div>
      </div>

      {/* 우측 줌 & 화면 이동 도구 */}
      <div className="flex items-center gap-1.5 shrink-0 whitespace-nowrap">
        <button
          type="button"
          onClick={onAutoLayout}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-surface-container hover:bg-surface-container-high border border-outline-variant text-on-surface font-semibold text-xs transition-colors cursor-pointer shrink-0"
          title="포스트잇과 회의 안건 카드를 바둑판 격자로 깔끔하게 자동 정렬"
        >
          <LayoutGrid size={13} className="text-secondary shrink-0" />
          <span className="hidden sm:inline">자동 정렬</span>
        </button>

        <div className="flex items-center bg-surface-container-low p-0.5 rounded-lg border border-outline-variant mr-1">
          <button
            type="button"
            onClick={onSelectMoveTool}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-[color,background-color,border-color,opacity,transform] cursor-pointer ${
              !isHandToolActive && !isSpaceHeld
                ? "bg-primary text-on-primary shadow-xs font-bold"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
            title="선택 도구 (단축키: V)"
          >
            <Move size={12} />
            <span className="hidden sm:inline">선택 (V)</span>
          </button>
          <button
            type="button"
            onClick={onToggleHandTool}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-[color,background-color,border-color,opacity,transform] cursor-pointer ${
              isHandToolActive || isSpaceHeld
                ? "bg-primary text-on-primary shadow-xs font-bold"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
            title="잡기 / 화면 이동 (단축키: H 또는 Space 홀드)"
          >
            <Hand size={12} />
            <span className="hidden sm:inline">잡기 (H/Space)</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onZoomOut}
          className="p-1.5 rounded-md bg-surface-container hover:bg-surface-container-high text-on-surface-variant cursor-pointer"
          title="축소"
        >
          <ZoomOut size={13} />
        </button>
        <span className="font-mono text-xs font-semibold px-1 text-on-surface min-w-[40px] text-center">
          {Math.round(zoomLevel * 100)}%
        </span>
        <button
          type="button"
          onClick={onZoomIn}
          className="p-1.5 rounded-md bg-surface-container hover:bg-surface-container-high text-on-surface-variant cursor-pointer"
          title="확대"
        >
          <ZoomIn size={13} />
        </button>
        <button
          type="button"
          onClick={onResetView}
          className="p-1.5 rounded-md bg-surface-container hover:bg-surface-container-high text-on-surface-variant cursor-pointer"
          title="화면 위치 및 배율 초기화"
        >
          <Maximize2 size={13} />
        </button>
        <div className="h-4 w-px bg-outline-variant mx-1" />
        <button
          type="button"
          onClick={onClearBoard}
          className="p-1.5 rounded-md bg-surface-container hover:bg-error/10 hover:text-error text-on-surface-variant transition-colors cursor-pointer"
          title="캔버스 비우기"
        >
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  );
}
