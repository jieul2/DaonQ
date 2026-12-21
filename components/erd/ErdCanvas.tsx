"use client";

import React, { useRef, useState } from "react";
import { ErdTable, ErdRelation, ErdField } from "./types";
import { LineStyle } from "./canvas/geometry";
import { ErdCanvasToolbar } from "./canvas/ErdCanvasToolbar";
import { ErdRelationsLayer } from "./canvas/ErdRelationsLayer";
import { ErdTableCard } from "./canvas/ErdTableCard";
import { ErdContextMenu } from "./canvas/ErdContextMenu";
import { useErdCanvasInteractions } from "./canvas/useErdCanvasInteractions";

export interface ErdCanvasProps {
  tables: ErdTable[];
  relations: ErdRelation[];
  pan: { x: number; y: number };
  zoom: number;
  onPanChange: (pan: { x: number; y: number }) => void;
  onZoomChange: (updater: (z: number) => number) => void;
  onAddTable: () => void;
  onAddRelation: () => void;
  onResetView: () => void;
  onEditTable: (table: ErdTable) => void;
  onDeleteTable: (tableId: string) => void;
  onAddField: (tableId: string) => void;
  onUpdateField: (
    tableId: string,
    fieldId: string,
    partial: Partial<ErdField>
  ) => void;
  onDeleteField: (tableId: string, fieldId: string) => void;
  onDeleteRelation: (relId: string) => void;
  onUpdateTablePos: (tableId: string, dx: number, dy: number) => void;
  onDragEnd: () => void;
  onAutoLayout?: () => void;
  onDuplicateTable?: (tableId: string) => void;
  onChangeTableColor?: (tableId: string, color: string) => void;
  onConnectRelation?: (
    fromTableId: string,
    toTableId: string,
    fromFieldId?: string,
    toFieldId?: string
  ) => void;
  onToggleRelationType?: (relId: string) => void;
}

export function ErdCanvas({
  tables,
  relations,
  pan,
  zoom,
  onPanChange,
  onZoomChange,
  onAddTable,
  onAddRelation,
  onResetView,
  onEditTable,
  onDeleteTable,
  onAddField,
  onUpdateField,
  onDeleteField,
  onDeleteRelation,
  onUpdateTablePos,
  onDragEnd,
  onAutoLayout,
  onDuplicateTable,
  onChangeTableColor,
  onConnectRelation,
  onToggleRelationType,
}: ErdCanvasProps) {
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const [lineStyle, setLineStyle] = useState<LineStyle>("orthogonal");

  const {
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
  } = useErdCanvasInteractions({
    canvasContainerRef,
    pan,
    zoom,
    onPanChange,
    onUpdateTablePos,
    onDragEnd,
    onConnectRelation,
  });

  return (
    <div className="space-y-3 relative">
      <ErdCanvasToolbar
        lineStyle={lineStyle}
        onLineStyleChange={setLineStyle}
        onAddTable={onAddTable}
        onAddRelation={onAddRelation}
        onAutoLayout={onAutoLayout}
        onResetView={onResetView}
        onZoomChange={onZoomChange}
      />

      {/* 캔버스 뷰포트 (무한 2D 평면) */}
      <div
        ref={canvasContainerRef}
        onMouseDown={handleCanvasMouseDown}
        onMouseMove={handleCanvasMouseMove}
        onMouseUp={handleCanvasMouseUp}
        onMouseLeave={handleCanvasMouseUp}
        onContextMenu={handleCanvasContextMenu}
        className="relative w-full h-[520px] sm:h-[640px] md:h-[720px] rounded-2xl border border-outline-variant bg-surface-container-lowest overflow-hidden cursor-grab active:cursor-grabbing shadow-inner select-none"
        style={{
          backgroundImage: `radial-gradient(var(--outline-variant) 1.2px, transparent 1.2px)`,
          backgroundSize: `${28 * zoom}px ${28 * zoom}px`,
          backgroundPosition: `${pan.x}px ${pan.y}px`,
        }}
      >
        <ErdRelationsLayer
          tables={tables}
          relations={relations}
          pan={pan}
          zoom={zoom}
          lineStyle={lineStyle}
          hoveredTableId={hoveredTableId}
          hoveredRelId={hoveredRelId}
          connectingState={connectingState}
          connectingCursor={connectingCursor}
          connectTarget={connectTarget}
          onHoverRel={setHoveredRelId}
          onToggleRelationType={onToggleRelationType}
          onDeleteRelation={onDeleteRelation}
        />

        {/* 테이블 카드 렌더링 컨테이너 */}
        <div
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: "0 0",
          }}
          className="absolute inset-0 pointer-events-none"
        >
          {tables.map((table) => (
            <ErdTableCard
              key={table.id}
              table={table}
              isHovered={hoveredTableId === table.id}
              connectingState={connectingState}
              connectTarget={connectTarget}
              activeTypePicker={activeTypePicker}
              customTypeInput={customTypeInput}
              onHoverTable={setHoveredTableId}
              onSetConnectTarget={setConnectTarget}
              onContextMenu={handleTableContextMenu}
              onStartDragTable={handleStartDragTable}
              onStartConnectTable={handleStartConnectTable}
              onStartConnectField={handleStartConnectField}
              onEditTable={onEditTable}
              onDeleteTable={onDeleteTable}
              onAddField={onAddField}
              onUpdateField={onUpdateField}
              onDeleteField={onDeleteField}
              onActiveTypePickerChange={setActiveTypePicker}
              onCustomTypeInputChange={setCustomTypeInput}
            />
          ))}
        </div>

        <ErdContextMenu
          menuState={menuState}
          onClose={closeContextMenu}
          onAddTable={onAddTable}
          onAddRelation={onAddRelation}
          onResetView={onResetView}
          onEditTable={onEditTable}
          onDeleteTable={onDeleteTable}
          onAddField={onAddField}
          onAutoLayout={onAutoLayout}
          onDuplicateTable={onDuplicateTable}
          onChangeTableColor={onChangeTableColor}
        />

        {/* 실시간 관계선 드래그 피드백 플로팅 배지 */}
        {connectingState && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 pointer-events-none animate-in fade-in slide-in-from-top-2">
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-surface-container-high/95 backdrop-blur-md border border-primary/50 shadow-md text-xs font-medium text-on-surface">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
              <span>
                <strong className="text-primary font-bold">
                  {
                    tables.find((t) => t.id === connectingState.fromTableId)
                      ?.name
                  }
                  .{connectingState.fromFieldName}
                </strong>
                {" → "}
                {connectTarget ? (
                  <strong className="text-emerald-500 font-bold">
                    {tables.find((t) => t.id === connectTarget.tableId)?.name}.
                    {connectTarget.fieldName}
                  </strong>
                ) : (
                  <span className="text-on-surface-variant font-normal">
                    대상 테이블 또는 컬럼 위로 마우스를 가져가세요
                  </span>
                )}
              </span>
            </div>
          </div>
        )}

        {/* 캔버스 좌측 하단 정보 배지 */}
        <div className="absolute left-4 bottom-14 sm:bottom-4 bg-surface-container-lowest/90 backdrop-blur-md border border-outline-variant/80 rounded-xl px-3 py-1.5 text-[11px] font-mono text-on-surface-variant pointer-events-none shadow-sm flex items-center gap-2">
          <span>배율: {Math.round(zoom * 100)}%</span>
          <span>·</span>
          <span>테이블 {tables.length}개</span>
          <span>·</span>
          <span>관계 {relations.length}개</span>
          <span className="hidden sm:inline opacity-75">
            · 팁: 각 컬럼의 연결 버튼을 드래그하여 컬럼 간 관계를 연결하세요
          </span>
        </div>
      </div>
    </div>
  );
}
