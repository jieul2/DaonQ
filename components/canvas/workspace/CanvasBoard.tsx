"use client";

import { StickyNote } from "lucide-react";
import {
  ContextMenu,
  type ContextMenuHeader,
  type ContextMenuSection,
} from "@/components/common/ContextMenu";
import { CanvasItemCard } from "./CanvasItemCard";
import { CanvasSelectionDock } from "./CanvasSelectionDock";
import type { CanvasItemData } from "./types";

interface CanvasBoardProps {
  canvasRef: React.RefObject<HTMLDivElement | null>;
  items: CanvasItemData[];
  zoomLevel: number;
  panOffset: { x: number; y: number };
  isPanning: boolean;
  isHandToolActive: boolean;
  isSpaceHeld: boolean;
  selectedItemId: string | null;
  draggingItemId: string | null;
  activeSticker: string | null;
  onSelectItem: (id: string | null) => void;
  onContextMenu: (e: React.MouseEvent, targetItem?: CanvasItemData) => void;
  onMouseDownCanvas: (e: React.MouseEvent) => void;
  onMouseMove: (e: React.MouseEvent) => void;
  onTouchStartCanvas: (e: React.TouchEvent) => void;
  onTouchMoveCanvas: (e: React.TouchEvent) => void;
  onTouchEndCanvas: () => void;
  onMouseDownItem: (e: React.MouseEvent, item: CanvasItemData) => void;
  onTouchStartItem: (e: React.TouchEvent, item: CanvasItemData) => void;
  onAddSticker: (id: string, sticker: string) => void;
  onToggleMeetingStatus: (id: string) => void;
  onDeleteItem: (id: string) => void;
  onUpdateContent: (id: string, content: string) => void;
  onVote: (id: string) => void;
  contextMenu: {
    isOpen: boolean;
    x: number;
    y: number;
    onClose: () => void;
    header?: ContextMenuHeader;
    sections: ContextMenuSection[];
  };
}

export function CanvasBoard({
  canvasRef,
  items,
  zoomLevel,
  panOffset,
  isPanning,
  isHandToolActive,
  isSpaceHeld,
  selectedItemId,
  draggingItemId,
  activeSticker,
  onSelectItem,
  onContextMenu,
  onMouseDownCanvas,
  onMouseMove,
  onTouchStartCanvas,
  onTouchMoveCanvas,
  onTouchEndCanvas,
  onMouseDownItem,
  onTouchStartItem,
  onAddSticker,
  onToggleMeetingStatus,
  onDeleteItem,
  onUpdateContent,
  onVote,
  contextMenu,
}: CanvasBoardProps) {
  const selectedItem = selectedItemId
    ? items.find((i) => i._id === selectedItemId) ?? null
    : null;

  return (
    <div
      ref={canvasRef}
      onContextMenu={(e) => onContextMenu(e)}
      onMouseDown={(e) => {
        if (e.target === canvasRef.current || isHandToolActive || isSpaceHeld) {
          onMouseDownCanvas(e);
        }
      }}
      onMouseMove={onMouseMove}
      onTouchStart={(e) => {
        if (e.target === canvasRef.current || isHandToolActive) {
          onTouchStartCanvas(e);
        }
      }}
      onTouchMove={onTouchMoveCanvas}
      onTouchEnd={onTouchEndCanvas}
      className={`relative w-full h-[calc(100vh-230px)] min-h-[580px] overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest shadow-inner touch-none ${
        isPanning
          ? "cursor-grabbing"
          : isHandToolActive || isSpaceHeld
          ? "cursor-grab"
          : "cursor-default"
      }`}
      style={{
        backgroundImage: "radial-gradient(var(--outline-variant) 1px, transparent 1px)",
        backgroundSize: `${24 * zoomLevel}px ${24 * zoomLevel}px`,
        backgroundPosition: `${panOffset.x}px ${panOffset.y}px`,
      }}
    >
      {/* 안내 워터마크 */}
      {items.length === 0 && (
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center gap-2">
          <div className="w-12 h-12 rounded-2xl bg-surface-container flex items-center justify-center text-primary/70">
            <StickyNote size={24} />
          </div>
          <h3 className="ui-section-title text-on-surface">캔버스가 비어 있습니다</h3>
          <p className="ui-caption text-on-surface-variant max-w-sm">
            상단의 [포스트잇 메모지 붙이기] 버튼을 눌러 아이디어를 등록하고, 마우스나 터치로 자유롭게 드래그하여 배치하세요.
          </p>
        </div>
      )}

      {/* 캔버스 아이템 렌더링 컨테이너 */}
      <div
        data-canvas-bg="true"
        onMouseDown={(e) => {
          if ((e.target as HTMLElement).getAttribute("data-canvas-bg") || isHandToolActive) {
            onMouseDownCanvas(e);
          }
        }}
        onTouchStart={(e) => {
          if ((e.target as HTMLElement).getAttribute("data-canvas-bg") || isHandToolActive) {
            onTouchStartCanvas(e);
          }
        }}
        className="w-full h-full relative"
        style={{
          transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoomLevel})`,
          transformOrigin: "0 0",
        }}
      >
        {items.map((item) => (
          <CanvasItemCard
            key={item._id}
            item={item}
            isSelected={selectedItemId === item._id}
            isDragging={draggingItemId === item._id}
            activeSticker={activeSticker}
            onContextMenu={onContextMenu}
            onMouseDown={onMouseDownItem}
            onTouchStart={onTouchStartItem}
            onSelect={onSelectItem}
            onAddSticker={onAddSticker}
            onToggleMeetingStatus={onToggleMeetingStatus}
            onDelete={onDeleteItem}
            onUpdateContent={onUpdateContent}
            onVote={onVote}
          />
        ))}
      </div>

      {/* 모바일/선택 아이템 하단 플로팅 액션 독 */}
      {selectedItem && (
        <CanvasSelectionDock
          selectedItem={selectedItem}
          onToggleMeetingStatus={onToggleMeetingStatus}
          onVote={onVote}
          onDelete={onDeleteItem}
          onClose={() => onSelectItem(null)}
        />
      )}

      {/* PC 단축키 안내 팁 */}
      <div className="absolute left-4 bottom-3 hidden md:flex bg-surface-container-lowest border border-outline-variant px-3 py-1.5 rounded-xl ui-caption text-on-surface-variant items-center gap-2 shadow-xs pointer-events-none">
        <span><strong>V</strong>: 선택</span>
        <span>•</span>
        <span><strong>H / Space 홀드</strong>: 잡기</span>
        <span>•</span>
        <span><strong>N/S</strong>: 포스트잇</span>
        <span>•</span>
        <span><strong>M</strong>: 회의안건</span>
        <span>•</span>
        <span><strong>Del</strong>: 삭제</span>
        <span>•</span>
        <span className="text-primary font-semibold">우클릭: 빠른 메뉴</span>
      </div>

      {/* 우클릭 컨텍스트 메뉴 (공통 Portal ContextMenu) */}
      <ContextMenu
        isOpen={contextMenu.isOpen}
        x={contextMenu.x}
        y={contextMenu.y}
        onClose={contextMenu.onClose}
        header={contextMenu.header}
        sections={contextMenu.sections}
      />
    </div>
  );
}
