"use client";

import React from "react";
import { Plus } from "lucide-react";
import { COLOR_MAP, MindmapNode, PanOffset } from "./types";
import { computeConnectorGeometry } from "./utils";
import { MindmapSelectionDock } from "./MindmapSelectionDock";

interface MindmapCanvasProps {
  canvasRef: React.RefObject<HTMLDivElement | null>;
  nodes: MindmapNode[];
  zoomLevel: number;
  panOffset: PanOffset;
  isPanning: boolean;
  isHandToolActive: boolean;
  isSpaceHeld: boolean;
  selectedNodeId: string | null;
  draggingNodeId: string | null;
  editingNodeId: string | null;
  editingText: string;
  onMouseDownCanvas: (e: React.MouseEvent) => void;
  onMouseMove: (e: React.MouseEvent) => void;
  onMouseUp: () => void;
  onTouchStartCanvas: (e: React.TouchEvent) => void;
  onTouchMoveCanvas: (e: React.TouchEvent) => void;
  onTouchEndCanvas: () => void;
  onContextMenuCanvas: (e: React.MouseEvent) => void;
  onMouseDownNode: (e: React.MouseEvent, nodeId: string) => void;
  onTouchStartNode: (e: React.TouchEvent, nodeId: string) => void;
  onSelectNode: (nodeId: string | null) => void;
  onContextMenuNode: (e: React.MouseEvent, nodeId: string) => void;
  onStartEditingNode: (node: MindmapNode) => void;
  onChangeEditingText: (value: string) => void;
  onFinishEditing: () => void;
  onCancelEditing: () => void;
  onAddChildNode: (parentNodeId: string) => void;
  onCycleNodeColor: (nodeId: string) => void;
  onDeleteNode: (nodeId: string) => void;
}

export function MindmapCanvas({
  canvasRef,
  nodes,
  zoomLevel,
  panOffset,
  isPanning,
  isHandToolActive,
  isSpaceHeld,
  selectedNodeId,
  draggingNodeId,
  editingNodeId,
  editingText,
  onMouseDownCanvas,
  onMouseMove,
  onMouseUp,
  onTouchStartCanvas,
  onTouchMoveCanvas,
  onTouchEndCanvas,
  onContextMenuCanvas,
  onMouseDownNode,
  onTouchStartNode,
  onSelectNode,
  onContextMenuNode,
  onStartEditingNode,
  onChangeEditingText,
  onFinishEditing,
  onCancelEditing,
  onAddChildNode,
  onCycleNodeColor,
  onDeleteNode,
}: MindmapCanvasProps) {
  const selectedNode = selectedNodeId
    ? nodes.find((n) => n.id === selectedNodeId) || null
    : null;

  const cursorClass = isPanning
    ? "cursor-grabbing"
    : isHandToolActive || isSpaceHeld
    ? "cursor-grab"
    : "cursor-default";

  return (
    <div
      ref={canvasRef}
      onMouseDown={onMouseDownCanvas}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onTouchStart={onTouchStartCanvas}
      onTouchMove={onTouchMoveCanvas}
      onTouchEnd={onTouchEndCanvas}
      onContextMenu={onContextMenuCanvas}
      className={`relative w-full h-[calc(100vh-230px)] min-h-[580px] rounded-xl border border-outline-variant overflow-hidden bg-surface-container-lowest select-none ${cursorClass}`}
      style={{
        backgroundImage:
          "radial-gradient(circle, var(--outline-variant) 1px, transparent 1px)",
        backgroundSize: "24px 24px",
        touchAction: "none",
      }}
    >
      {/* 확대/축소 및 패닝 이동 컨테이너 */}
      <div
        className={`absolute inset-0 origin-top-left ${
          isPanning ? "" : "transition-transform duration-75"
        }`}
        style={{
          transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoomLevel})`,
          transformOrigin: "0 0",
          width: "3000px",
          height: "2400px",
        }}
      >
        {/* SVG 곡선 커넥터 레이어 */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-0">
          {nodes
            .filter((n) => n.parentId)
            .map((node) => {
              const parent = nodes.find((p) => p.id === node.parentId);
              if (!parent) return null;
              const { pathData, strokeColor } = computeConnectorGeometry(parent, node);
              return (
                <path
                  key={`line-${parent.id}-${node.id}`}
                  d={pathData}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth="2.5"
                  strokeOpacity="0.6"
                  strokeLinecap="round"
                />
              );
            })}
        </svg>

        {/* 캔버스 노드들 */}
        {nodes.map((node) => {
          const isDragging = draggingNodeId === node.id;
          const isEditing = editingNodeId === node.id;
          const isSelected = selectedNodeId === node.id;
          const colorDef = COLOR_MAP[node.color || "primary"] || COLOR_MAP.primary;

          return (
            <div
              key={node.id}
              onMouseDown={(e) => onMouseDownNode(e, node.id)}
              onTouchStart={(e) => onTouchStartNode(e, node.id)}
              onClick={(e) => {
                e.stopPropagation();
                onSelectNode(node.id);
              }}
              onContextMenu={(e) => onContextMenuNode(e, node.id)}
              onDoubleClick={() => onStartEditingNode(node)}
              style={{
                left: `${node.x}px`,
                top: `${node.y}px`,
                transform: "translate(-50%, -50%)",
              }}
              className={`absolute z-10 px-4 py-2.5 rounded-2xl border-2 cursor-grab active:cursor-grabbing backdrop-blur-xs ${
                colorDef.bg
              } ${colorDef.border} ${
                isDragging
                  ? "shadow-md scale-105 z-30 opacity-90 transition-none"
                  : "shadow-xs transition-[box-shadow,border-color,background-color] hover:shadow-sm"
              } ${node.isRoot ? "ring-2 ring-primary/40 px-5 py-3.5" : ""} ${
                isSelected
                  ? "ring-2 ring-primary ring-offset-2 ring-offset-background scale-102"
                  : ""
              }`}
            >
              {isEditing ? (
                <input
                  type="text"
                  value={editingText}
                  autoFocus
                  onMouseDown={(e) => e.stopPropagation()}
                  onTouchStart={(e) => e.stopPropagation()}
                  onChange={(e) => onChangeEditingText(e.target.value)}
                  onBlur={onFinishEditing}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") onFinishEditing();
                    if (e.key === "Escape") onCancelEditing();
                  }}
                  className="bg-surface-container-lowest text-on-surface text-xs font-bold px-2 py-1 rounded-lg border border-primary outline-hidden min-w-[120px]"
                />
              ) : (
                <div className="flex items-center gap-2">
                  <span
                    className={`font-bold select-none text-xs sm:text-sm whitespace-nowrap ${
                      node.isRoot ? "text-on-surface" : colorDef.text
                    }`}
                  >
                    {node.label}
                  </span>
                  <button
                    type="button"
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onAddChildNode(node.id);
                    }}
                    className="w-5 h-5 rounded-full bg-primary/20 hover:bg-primary text-primary hover:text-on-primary flex items-center justify-center transition-colors cursor-pointer text-xs"
                    title="하위 가지 추가"
                  >
                    <Plus size={11} />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 노드 빠른 제어 독 */}
      {selectedNode && (
        <MindmapSelectionDock
          node={selectedNode}
          onAddChild={onAddChildNode}
          onStartEdit={onStartEditingNode}
          onCycleColor={onCycleNodeColor}
          onDelete={(nodeId) => {
            onDeleteNode(nodeId);
            onSelectNode(null);
          }}
          onClearSelection={() => onSelectNode(null)}
        />
      )}

      {/* 하단 좌측 단축키 안내 */}
      <div className="absolute left-4 bottom-4 hidden md:flex bg-surface-container-lowest border border-outline-variant px-3 py-1.5 rounded-xl ui-caption text-on-surface-variant items-center gap-2 pointer-events-none">
        <span>
          <strong>V</strong>: 선택
        </span>
        <span>·</span>
        <span>
          <strong>H / Space 홀드</strong>: 화면 이동
        </span>
        <span>·</span>
        <span>
          <strong>Tab</strong>: 하위 추가
        </span>
        <span>·</span>
        <span>
          <strong>Enter</strong>: 수정
        </span>
        <span>·</span>
        <span>
          <strong>Del</strong>: 삭제
        </span>
      </div>
    </div>
  );
}
