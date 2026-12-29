"use client";

import React from "react";
import {
  ArrowLeft,
  Hand,
  LayoutGrid,
  Move,
  Plus,
  RotateCcw,
  Share2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { SaveStatus, SaveStatusIndicator } from "@/components/common/SaveStatusIndicator";

interface MindmapHeaderProps {
  mapTitle: string;
  saveStatus: SaveStatus;
  savedTimeStr: string;
  zoomLevel: number;
  isHandToolActive: boolean;
  isSpaceHeld: boolean;
  onBackToList: () => void;
  onZoomOut: () => void;
  onZoomIn: () => void;
  onResetView: () => void;
  onSelectMode: () => void;
  onToggleHandMode: () => void;
  onAutoLayout: () => void;
  onAddRootNode: () => void;
  onOpenShareModal: () => void;
  onOpenCreateModal: () => void;
}

export function MindmapHeader({
  mapTitle,
  saveStatus,
  savedTimeStr,
  zoomLevel,
  isHandToolActive,
  isSpaceHeld,
  onBackToList,
  onZoomOut,
  onZoomIn,
  onResetView,
  onSelectMode,
  onToggleHandMode,
  onAutoLayout,
  onAddRootNode,
  onOpenShareModal,
  onOpenCreateModal,
}: MindmapHeaderProps) {
  const isHandActive = isHandToolActive || isSpaceHeld;

  return (
    <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 border-b border-outline-variant pb-3">
      <div className="flex items-start sm:items-center gap-2 flex-wrap sm:flex-nowrap min-w-0 flex-1 w-full">
        <button
          type="button"
          onClick={onBackToList}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-container hover:bg-surface-container-high border border-outline-variant text-xs font-bold text-on-surface transition-colors cursor-pointer mr-1 shrink-0 mt-0.5 sm:mt-0"
          title="마인드맵 목록으로 돌아가기"
        >
          <ArrowLeft size={14} className="text-primary" />
          <span>목록으로</span>
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            <h1 className="ui-page-title text-on-surface break-keep truncate max-w-[240px] sm:max-w-md md:max-w-xl">
              {mapTitle}
            </h1>
            <span className="ui-badge px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-600 dark:text-violet-400 text-[11px] font-bold shrink-0">
              CANVAS
            </span>
          </div>
          <p className="ui-page-subtitle break-keep text-xs sm:text-sm text-on-surface-variant line-clamp-2 md:line-clamp-none">
            노드를 드래그해 이동하고 <strong>우클릭</strong>으로 가지 추가·수정·삭제·색상을 변경합니다.
          </p>
        </div>
      </div>

      {/* 우측 도구: 저장 상태 & 줌 컨트롤 & 액션 버튼 */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar scrollbar-none flex-nowrap py-1 max-w-full w-full xl:w-auto xl:shrink-0 text-sm">
        <SaveStatusIndicator status={saveStatus} savedAt={savedTimeStr} />

        {/* 줌 컨트롤 */}
        <div className="flex items-center gap-0.5 bg-surface-container rounded-xl p-1 border border-outline-variant shrink-0 whitespace-nowrap">
          <button
            type="button"
            onClick={onZoomOut}
            className="p-1 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors cursor-pointer"
            title="축소"
          >
            <ZoomOut size={14} />
          </button>
          <span className="text-[11px] font-mono font-bold px-1.5 text-on-surface">
            {Math.round(zoomLevel * 100)}%
          </span>
          <button
            type="button"
            onClick={onZoomIn}
            className="p-1 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors cursor-pointer"
            title="확대"
          >
            <ZoomIn size={14} />
          </button>
          <button
            type="button"
            onClick={onResetView}
            className="p-1 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors cursor-pointer"
            title="화면 위치 및 크기 초기화"
          >
            <RotateCcw size={13} />
          </button>
        </div>

        {/* 선택 (V) vs 잡기/화면 이동 (H / Space) */}
        <div className="flex items-center bg-surface-container-low p-0.5 rounded-xl border border-outline-variant shrink-0">
          <button
            type="button"
            onClick={onSelectMode}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-[color,background-color,border-color,opacity,transform] cursor-pointer shrink-0 whitespace-nowrap ${
              !isHandActive
                ? "bg-primary text-on-primary font-bold"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
            title="선택 도구 (단축키: V)"
          >
            <Move size={13} />
            <span>선택 (V)</span>
          </button>
          <button
            type="button"
            onClick={onToggleHandMode}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-[color,background-color,border-color,opacity,transform] cursor-pointer shrink-0 whitespace-nowrap ${
              isHandActive
                ? "bg-primary text-on-primary font-bold"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
            title="잡기 / 화면 이동 (단축키: H 또는 Space 홀드)"
          >
            <Hand size={13} />
            <span>잡기 (H/Space)</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onAutoLayout}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-container border border-outline-variant hover:bg-surface-container-high text-on-surface text-xs font-semibold transition-[color,background-color,border-color,opacity,transform] cursor-pointer shrink-0 whitespace-nowrap"
          title="마인드맵 가지를 트리 계층 구조로 자동 정렬"
        >
          <LayoutGrid size={14} className="text-secondary" />
          <span>자동 정렬</span>
        </button>

        <button
          type="button"
          onClick={onAddRootNode}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-container border border-outline-variant hover:border-primary text-on-surface text-xs font-semibold transition-[color,background-color,border-color,opacity,transform] cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Plus size={14} className="text-primary" />
          <span>새 노드</span>
        </button>

        <button
          type="button"
          onClick={onOpenShareModal}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/10 border border-primary/30 hover:bg-primary/20 text-primary text-xs font-bold transition-[color,background-color,border-color,opacity,transform] cursor-pointer shrink-0 whitespace-nowrap"
          title="회원 이메일을 입력하여 이 마인드맵 협업 공유"
        >
          <Share2 size={14} />
          <span>공유 · 협업</span>
        </button>

        <button
          type="button"
          onClick={onOpenCreateModal}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-90 transition-opacity cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Plus size={14} />
          <span>새 맵</span>
        </button>
      </div>
    </div>
  );
}
