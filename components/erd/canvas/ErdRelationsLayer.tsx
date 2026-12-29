"use client";

import React from "react";
import { X } from "lucide-react";
import { ErdTable, ErdRelation } from "../types";
import {
  LineStyle,
  ConnectingState,
  ConnectTarget,
  getFieldAnchor,
  getRelationAnchors,
  computeRelationPath,
  computeGuidePath,
} from "./geometry";

interface ErdRelationsLayerProps {
  tables: ErdTable[];
  relations: ErdRelation[];
  pan: { x: number; y: number };
  zoom: number;
  lineStyle: LineStyle;
  hoveredTableId: string | null;
  hoveredRelId: string | null;
  connectingState: ConnectingState | null;
  connectingCursor: { x: number; y: number } | null;
  connectTarget: ConnectTarget | null;
  onHoverRel: (relId: string | null) => void;
  onToggleRelationType?: (relId: string) => void;
  onDeleteRelation: (relId: string) => void;
}

export function ErdRelationsLayer({
  tables,
  relations,
  pan,
  zoom,
  lineStyle,
  hoveredTableId,
  hoveredRelId,
  connectingState,
  connectingCursor,
  connectTarget,
  onHoverRel,
  onToggleRelationType,
  onDeleteRelation,
}: ErdRelationsLayerProps) {
  const renderGuideLine = () => {
    if (!connectingState || !connectingCursor) return null;

    const { startX, startY } = connectingState;
    let endX = connectingCursor.x;
    let endY = connectingCursor.y;

    if (connectTarget) {
      const targetTable = tables.find((t) => t.id === connectTarget.tableId);
      if (targetTable) {
        const side = targetTable.x > startX ? "left" : "right";
        const targetAnchor = getFieldAnchor(
          targetTable,
          connectTarget.fieldId,
          side
        );
        endX = targetAnchor.x;
        endY = targetAnchor.y;
      }
    }

    const guidePath = computeGuidePath(startX, startY, endX, endY, lineStyle);
    const guideStroke = connectTarget
      ? "rgb(16, 185, 129)"
      : "var(--primary)";

    return (
      <g className="pointer-events-none">
        <path
          d={guidePath}
          fill="none"
          stroke={guideStroke}
          strokeWidth="2.8"
          strokeDasharray="6,4"
          markerEnd="url(#erd-arrow)"
          className="animate-pulse"
        />
        <circle cx={startX} cy={startY} r="5" fill="var(--primary)" />
        <circle
          cx={endX}
          cy={endY}
          r={connectTarget ? "6" : "4"}
          fill={guideStroke}
        />
      </g>
    );
  };

  return (
    <svg className="absolute inset-0 w-full h-full pointer-events-none z-10 overflow-visible">
      <defs>
        <marker
          id="erd-arrow"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="var(--primary)" />
        </marker>
        <marker
          id="erd-circle"
          viewBox="0 0 10 10"
          refX="5"
          refY="5"
          markerWidth="6"
          markerHeight="6"
        >
          <circle cx="5" cy="5" r="3.5" fill="var(--primary)" />
        </marker>
      </defs>

      {/* pan/zoom 시 테이블 카드와 동일 transform 레이어에서 동기화 */}
      <g
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: "0 0",
        }}
      >
        {relations.map((rel) => {
          const fromTable = tables.find(
            (t) => t.id === rel.fromTable || t.name === rel.fromTable
          );
          const toTable = tables.find(
            (t) => t.id === rel.toTable || t.name === rel.toTable
          );
          if (!fromTable || !toTable) return null;

          const { start, end, alignment } = getRelationAnchors(
            fromTable,
            rel.fromField,
            toTable,
            rel.toField
          );
          const { pathD, midX, midY } = computeRelationPath(
            start,
            end,
            alignment,
            lineStyle
          );

          const isConnectedToHovered =
            hoveredTableId === fromTable.id || hoveredTableId === toTable.id;
          const isSelfHovered = hoveredRelId === rel.id;
          const isAnyHovered = Boolean(hoveredTableId || hoveredRelId);

          let strokeOpacity = 0.75;
          let strokeWidth = 2.2;
          if (isAnyHovered) {
            if (isSelfHovered || isConnectedToHovered) {
              strokeOpacity = 1.0;
              strokeWidth = 2.8;
            } else {
              strokeOpacity = 0.22;
            }
          }

          const fromFieldObj = rel.fromField
            ? fromTable.fields.find(
                (f) => f.id === rel.fromField || f.name === rel.fromField
              )
            : fromTable.fields.find((f) => f.isPrimaryKey) ||
              fromTable.fields[0];
          const toFieldObj = rel.toField
            ? toTable.fields.find(
                (f) => f.id === rel.toField || f.name === rel.toField
              )
            : toTable.fields.find((f) => f.isPrimaryKey) || toTable.fields[0];
          const relTooltip = `${fromTable.name}.${fromFieldObj?.name || "pk"} → ${toTable.name}.${toFieldObj?.name || "fk"}`;

          return (
            <g
              key={rel.id}
              className="pointer-events-auto group cursor-pointer"
              onMouseEnter={() => onHoverRel(rel.id)}
              onMouseLeave={() => onHoverRel(null)}
            >
              <title>{relTooltip}</title>
              {/* 클릭/호버 감지용 히트박스 경로 */}
              <path
                d={pathD}
                fill="none"
                stroke="transparent"
                strokeWidth="16"
                className="cursor-pointer"
                onClick={() => onToggleRelationType?.(rel.id)}
              />

              {/* 실제 관계선 경로 */}
              <path
                d={pathD}
                fill="none"
                stroke="var(--primary)"
                strokeWidth={strokeWidth}
                strokeDasharray={rel.type === "N:M" ? "6,4" : undefined}
                markerEnd="url(#erd-arrow)"
                markerStart="url(#erd-circle)"
                style={{ opacity: strokeOpacity }}
                className="transition-[color,background-color,border-color,opacity,transform] duration-100"
              />

              <circle
                cx={start.x}
                cy={start.y}
                r={isSelfHovered ? 4.5 : 3.5}
                fill="var(--primary)"
              />
              <circle
                cx={end.x}
                cy={end.y}
                r={isSelfHovered ? 4.5 : 3.5}
                fill="var(--primary)"
              />

              {/* 중앙 카디널리티 배지 (1:1, 1:N, N:M 전환 및 삭제) */}
              <foreignObject
                x={midX - 44}
                y={midY - 14}
                width={88}
                height={28}
                className="overflow-visible"
              >
                <div className="flex items-center justify-center">
                  <div
                    className={`group/badge flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-surface-container-high border border-outline-variant text-primary shadow-sm transition-[color,background-color,border-color,opacity,transform] select-none ${
                      isSelfHovered || isConnectedToHovered
                        ? "scale-110 ring-2 ring-primary/40 shadow-md"
                        : ""
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleRelationType?.(rel.id)}
                      className="hover:underline cursor-pointer"
                      title={`${relTooltip} (클릭하여 관계 변경: 1:1 ↔ 1:N ↔ N:M)`}
                    >
                      {rel.type}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteRelation(rel.id);
                      }}
                      className="opacity-0 group-hover/badge:opacity-100 hover:text-error transition-opacity ml-0.5 cursor-pointer"
                      title="관계선 삭제"
                    >
                      <X size={11} />
                    </button>
                  </div>
                </div>
              </foreignObject>
            </g>
          );
        })}

        {renderGuideLine()}
      </g>
    </svg>
  );
}
