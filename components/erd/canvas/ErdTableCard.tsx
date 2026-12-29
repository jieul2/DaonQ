"use client";

import React from "react";
import {
  Plus,
  Link2,
  Edit3,
  Trash2,
  TableProperties,
  Key,
  Check,
} from "lucide-react";
import {
  ErdTable,
  ErdField,
  CARD_WIDTH,
  HEADER_HEIGHT,
  ROW_HEIGHT,
} from "../types";
import {
  COMMON_DATA_TYPES,
  TABLE_COLOR_STYLES,
  ConnectingState,
  ConnectTarget,
} from "./geometry";

interface ErdTableCardProps {
  table: ErdTable;
  isHovered: boolean;
  connectingState: ConnectingState | null;
  connectTarget: ConnectTarget | null;
  activeTypePicker: string | null;
  customTypeInput: string;
  onHoverTable: (tableId: string | null) => void;
  onSetConnectTarget: (target: ConnectTarget | null) => void;
  onContextMenu: (e: React.MouseEvent, table: ErdTable) => void;
  onStartDragTable: (e: React.MouseEvent, tableId: string) => void;
  onStartConnectTable: (e: React.MouseEvent, table: ErdTable) => void;
  onStartConnectField: (
    e: React.MouseEvent,
    table: ErdTable,
    field: ErdField
  ) => void;
  onEditTable: (table: ErdTable) => void;
  onDeleteTable: (tableId: string) => void;
  onAddField: (tableId: string) => void;
  onUpdateField: (
    tableId: string,
    fieldId: string,
    partial: Partial<ErdField>
  ) => void;
  onDeleteField: (tableId: string, fieldId: string) => void;
  onActiveTypePickerChange: (pickerKey: string | null) => void;
  onCustomTypeInputChange: (value: string) => void;
}

export function ErdTableCard({
  table,
  isHovered,
  connectingState,
  connectTarget,
  activeTypePicker,
  customTypeInput,
  onHoverTable,
  onSetConnectTarget,
  onContextMenu,
  onStartDragTable,
  onStartConnectTable,
  onStartConnectField,
  onEditTable,
  onDeleteTable,
  onAddField,
  onUpdateField,
  onDeleteField,
  onActiveTypePickerChange,
  onCustomTypeInputChange,
}: ErdTableCardProps) {
  const colorStyle =
    TABLE_COLOR_STYLES[table.color || "primary"] || TABLE_COLOR_STYLES.primary;
  const isDropTargetTable =
    Boolean(connectingState) &&
    connectingState?.fromTableId !== table.id &&
    connectTarget?.tableId === table.id;

  return (
    <div
      data-table-card
      onMouseEnter={() => {
        onHoverTable(table.id);
        if (connectingState && connectingState.fromTableId !== table.id) {
          const targetPk =
            table.fields.find((f) => f.isPrimaryKey) || table.fields[0];
          if (targetPk && !connectTarget) {
            onSetConnectTarget({
              tableId: table.id,
              fieldId: targetPk.id,
              fieldName: targetPk.name,
            });
          }
        }
      }}
      onMouseLeave={() => {
        onHoverTable(null);
        if (connectTarget?.tableId === table.id) {
          onSetConnectTarget(null);
        }
      }}
      onContextMenu={(e) => onContextMenu(e, table)}
      style={{
        transform: `translate(${table.x}px, ${table.y}px)`,
        width: CARD_WIDTH,
      }}
      className={`absolute pointer-events-auto bg-surface-container-lowest border rounded-lg shadow-sm overflow-visible transition-shadow duration-100 z-20 group ${
        isDropTargetTable
          ? "border-emerald-500 ring-4 ring-emerald-500/35 scale-[1.01] shadow-md"
          : isHovered
          ? "border-primary ring-2 ring-primary/35 shadow-md"
          : "border-outline-variant hover:border-primary/60 hover:shadow-md"
      }`}
    >
      {/* 테이블 헤더 바 (드래그 이동 핸들) */}
      <div
        onMouseDown={(e) => onStartDragTable(e, table.id)}
        style={{ height: HEADER_HEIGHT }}
        className={`p-3 rounded-t-2xl border-b border-outline-variant/60 flex items-center justify-between cursor-move select-none ${colorStyle.bg}`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <TableProperties size={16} className={colorStyle.text} />
          <div className="min-w-0">
            <span className="font-bold text-sm text-on-surface truncate block">
              {table.name}
            </span>
            {table.comment && (
              <span className="text-[11px] text-on-surface-variant truncate block font-light">
                {table.comment}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
          <button
            type="button"
            data-connect-handle
            onMouseDown={(e) => onStartConnectTable(e, table)}
            className="p-1 rounded-md text-primary bg-primary/10 hover:bg-primary hover:text-on-primary transition-[color,background-color,border-color,opacity,transform] cursor-crosshair"
            title="이 테이블의 기본키(PK)를 드래그하여 다른 테이블로 관계선을 연결하세요"
          >
            <Link2 size={13} />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEditTable(table);
            }}
            className="p-1 rounded text-on-surface-variant hover:text-primary hover:bg-surface-container cursor-pointer"
            title="테이블 수정"
          >
            <Edit3 size={13} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDeleteTable(table.id);
            }}
            className="p-1 rounded text-on-surface-variant hover:text-error hover:bg-surface-container cursor-pointer"
            title="테이블 삭제"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {/* 컬럼 및 필드 목록 */}
      <div className="p-2 space-y-1 max-h-[360px] overflow-y-auto">
        {table.fields.map((field) => {
          const pickerKey = `${table.id}:${field.id}`;
          const isPickerOpen = activeTypePicker === pickerKey;
          const isFieldTarget =
            connectTarget?.tableId === table.id &&
            connectTarget?.fieldId === field.id;
          const isFieldSource =
            connectingState?.fromTableId === table.id &&
            connectingState?.fromFieldId === field.id;

          return (
            <div
              key={field.id}
              data-field-row
              onMouseEnter={() => {
                if (
                  connectingState &&
                  connectingState.fromTableId !== table.id
                ) {
                  onSetConnectTarget({
                    tableId: table.id,
                    fieldId: field.id,
                    fieldName: field.name,
                  });
                }
              }}
              style={{ height: ROW_HEIGHT }}
              className={`relative flex items-center justify-between px-2 rounded-lg text-xs transition-[color,background-color,border-color,opacity,transform] group/field ${
                isFieldTarget
                  ? "bg-emerald-500/15 ring-2 ring-emerald-500 text-emerald-600 font-semibold scale-[1.01]"
                  : isFieldSource
                  ? "bg-primary/15 ring-2 ring-primary font-semibold"
                  : "hover:bg-surface-container-low text-on-surface"
              }`}
            >
              {/* 좌측: PK 토글 + 필드 이름 인라인 입력 */}
              <div className="flex items-center gap-1.5 min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateField(table.id, field.id, {
                      isPrimaryKey: !field.isPrimaryKey,
                    })
                  }
                  className={`shrink-0 p-1 rounded-md transition-[color,background-color,border-color,opacity,transform] cursor-pointer ${
                    field.isPrimaryKey
                      ? "text-amber-500 bg-amber-500/15 ring-1 ring-amber-500/40"
                      : "text-on-surface-variant/30 hover:text-amber-500 hover:bg-surface-container"
                  }`}
                  title={
                    field.isPrimaryKey
                      ? "기본키(PK) 해제 (클릭)"
                      : "기본키(PK)로 지정 (클릭)"
                  }
                >
                  <Key
                    size={12}
                    className={field.isPrimaryKey ? "fill-amber-500/30" : ""}
                  />
                </button>

                <input
                  type="text"
                  value={field.name}
                  onChange={(e) =>
                    onUpdateField(table.id, field.id, { name: e.target.value })
                  }
                  className="bg-transparent font-medium text-on-surface focus:bg-surface-container-high px-1 py-0.5 rounded text-xs truncate focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 flex-1 min-w-0"
                  placeholder="column_name"
                />
              </div>

              {/* 우측: 연결 핸들 + 자료형 배지 + 삭제 버튼 */}
              <div className="flex items-center gap-1 shrink-0 relative">
                <button
                  type="button"
                  data-connect-handle
                  onMouseDown={(e) => onStartConnectField(e, table, field)}
                  className={`p-1 rounded-md transition-[color,background-color,border-color,opacity,transform] cursor-crosshair ${
                    isFieldSource
                      ? "bg-primary text-on-primary ring-1 ring-primary"
                      : isFieldTarget
                      ? "bg-emerald-500 text-white"
                      : "opacity-0 group-hover/field:opacity-100 text-primary hover:bg-primary/20"
                  }`}
                  title={`${table.name}.${field.name} 컬럼에서 드래그하여 다른 컬럼으로 관계선 연결`}
                >
                  <Link2 size={11} />
                </button>

                <button
                  type="button"
                  data-type-picker-trigger
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isPickerOpen) {
                      onActiveTypePickerChange(null);
                    } else {
                      onActiveTypePickerChange(pickerKey);
                      onCustomTypeInputChange(field.type);
                    }
                  }}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold transition-[color,background-color,border-color,opacity,transform] cursor-pointer ${
                    isPickerOpen
                      ? "bg-primary text-on-primary shadow-xs"
                      : "bg-surface-container border border-outline-variant/60 text-primary hover:bg-primary/15"
                  }`}
                  title="자료형 변경 (클릭)"
                >
                  {field.type || "VARCHAR"}
                </button>

                {isPickerOpen && (
                  <div
                    data-type-picker-popup
                    className="absolute right-0 top-full mt-1 z-50 bg-surface-container-lowest border border-outline-variant rounded-xl shadow-md p-2 w-48 text-xs animate-in fade-in zoom-in-95 duration-100"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="text-[11px] font-semibold text-on-surface-variant mb-1 px-1">
                      자료형 선택
                    </div>
                    <div className="grid grid-cols-2 gap-1 mb-2">
                      {COMMON_DATA_TYPES.map((dataType) => (
                        <button
                          key={dataType}
                          type="button"
                          onClick={() => {
                            onUpdateField(table.id, field.id, {
                              type: dataType,
                            });
                            onActiveTypePickerChange(null);
                          }}
                          className={`px-1.5 py-1 text-[11px] font-mono rounded text-left truncate cursor-pointer transition-colors ${
                            field.type === dataType
                              ? "bg-primary text-on-primary font-bold"
                              : "hover:bg-surface-container text-on-surface"
                          }`}
                        >
                          {dataType}
                        </button>
                      ))}
                    </div>

                    <div className="pt-1.5 border-t border-outline-variant/50 flex items-center gap-1">
                      <input
                        type="text"
                        value={customTypeInput}
                        onChange={(e) =>
                          onCustomTypeInputChange(e.target.value)
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && customTypeInput.trim()) {
                            onUpdateField(table.id, field.id, {
                              type: customTypeInput.trim(),
                            });
                            onActiveTypePickerChange(null);
                          }
                        }}
                        placeholder="직접 입력..."
                        className="w-full text-[11px] font-mono px-2 py-1 rounded bg-surface-container border border-outline-variant/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus:border-primary text-on-surface"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (customTypeInput.trim()) {
                            onUpdateField(table.id, field.id, {
                              type: customTypeInput.trim(),
                            });
                            onActiveTypePickerChange(null);
                          }
                        }}
                        className="p-1 rounded bg-primary text-on-primary hover:bg-primary/90 cursor-pointer shrink-0"
                        title="적용"
                      >
                        <Check size={12} />
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => onDeleteField(table.id, field.id)}
                  className="opacity-0 group-hover/field:opacity-100 p-1 text-on-surface-variant hover:text-error transition-opacity cursor-pointer"
                  title="컬럼 삭제"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* 하단 컬럼 추가 버튼 */}
      <div className="p-2 border-t border-outline-variant/40 bg-surface-container-low/40 rounded-b-2xl">
        <button
          type="button"
          onClick={() => onAddField(table.id)}
          className="w-full py-1 text-center text-xs font-semibold text-primary hover:bg-primary/10 rounded-lg transition-colors flex items-center justify-center gap-1 cursor-pointer"
        >
          <Plus size={13} />
          <span>컬럼 추가</span>
        </button>
      </div>
    </div>
  );
}
