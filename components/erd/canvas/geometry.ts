import { ErdTable, CARD_WIDTH, HEADER_HEIGHT, ROW_HEIGHT } from "../types";

export type LineStyle = "orthogonal" | "bezier";

export type RelationAlignment =
  | "horizontal-lr"
  | "horizontal-rl"
  | "loop-right"
  | "loop-left";

export interface AnchorPoint {
  x: number;
  y: number;
  direction: "left" | "right";
}

export interface ConnectingState {
  fromTableId: string;
  fromFieldId: string;
  fromFieldName: string;
  startX: number;
  startY: number;
}

export interface ConnectTarget {
  tableId: string;
  fieldId: string;
  fieldName: string;
}

export type ErdContextTarget =
  | { type: "canvas" }
  | { type: "table"; table: ErdTable };

export const COMMON_DATA_TYPES = [
  "VARCHAR(255)",
  "INT",
  "BIGINT",
  "BOOLEAN",
  "TIMESTAMP",
  "TEXT",
  "JSON",
  "UUID",
  "DECIMAL",
];

export const TABLE_COLOR_STYLES: Record<
  string,
  { bg: string; border: string; text: string; swatch: string; label: string }
> = {
  primary: {
    bg: "bg-primary/10",
    border: "border-primary/40",
    text: "text-primary",
    swatch: "var(--primary)",
    label: "기본 (Primary)",
  },
  blue: {
    bg: "bg-blue-500/10",
    border: "border-blue-500/40",
    text: "text-blue-500",
    swatch: "rgb(59, 130, 246)",
    label: "블루",
  },
  purple: {
    bg: "bg-purple-500/10",
    border: "border-purple-500/40",
    text: "text-purple-500",
    swatch: "rgb(168, 85, 247)",
    label: "퍼플",
  },
  emerald: {
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/40",
    text: "text-emerald-500",
    swatch: "rgb(16, 185, 129)",
    label: "에메랄드",
  },
  rose: {
    bg: "bg-rose-500/10",
    border: "border-rose-500/40",
    text: "text-rose-500",
    swatch: "rgb(244, 63, 94)",
    label: "로즈",
  },
  amber: {
    bg: "bg-amber-500/10",
    border: "border-amber-500/40",
    text: "text-amber-500",
    swatch: "rgb(245, 158, 11)",
    label: "앰버",
  },
};

export const TABLE_COLOR_OPTIONS = Object.entries(TABLE_COLOR_STYLES).map(
  ([id, value]) => ({
    id,
    label: value.label,
    swatch: value.swatch,
  })
);

const ROW_GAP = 4;
const CONTAINER_PADDING_Y = 8;

/**
 * 객체(컬럼/필드) 단위의 좌우 앵커 좌표 계산
 */
export function getFieldAnchor(
  table: ErdTable,
  fieldId?: string,
  side: "left" | "right" = "right"
): AnchorPoint {
  let fieldIndex = 0;
  if (fieldId) {
    const idx = table.fields.findIndex(
      (f) => f.id === fieldId || f.name === fieldId
    );
    if (idx !== -1) fieldIndex = idx;
  } else {
    const pkIdx = table.fields.findIndex((f) => f.isPrimaryKey);
    if (pkIdx !== -1) fieldIndex = pkIdx;
  }

  // HEADER_HEIGHT(52) + 컨테이너 p-2(8px) + idx * (ROW_HEIGHT(38) + gap(4px)) + ROW_HEIGHT/2(19)
  const y =
    table.y +
    HEADER_HEIGHT +
    CONTAINER_PADDING_Y +
    fieldIndex * (ROW_HEIGHT + ROW_GAP) +
    ROW_HEIGHT / 2;
  const x = side === "right" ? table.x + CARD_WIDTH : table.x;

  return { x, y, direction: side };
}

/**
 * 두 테이블 및 필드 간의 최적 앵커 좌표 계산 (상대적 위치에 따라 좌/우 포트 자동 분기)
 */
export function getRelationAnchors(
  fromTable: ErdTable,
  fromFieldId: string | undefined,
  toTable: ErdTable,
  toFieldId: string | undefined
) {
  if (fromTable.x + CARD_WIDTH + 20 <= toTable.x) {
    return {
      start: getFieldAnchor(fromTable, fromFieldId, "right"),
      end: getFieldAnchor(toTable, toFieldId, "left"),
      alignment: "horizontal-lr" as const,
    };
  }
  if (toTable.x + CARD_WIDTH + 20 <= fromTable.x) {
    return {
      start: getFieldAnchor(fromTable, fromFieldId, "left"),
      end: getFieldAnchor(toTable, toFieldId, "right"),
      alignment: "horizontal-rl" as const,
    };
  }
  if (fromTable.x <= toTable.x) {
    return {
      start: getFieldAnchor(fromTable, fromFieldId, "right"),
      end: getFieldAnchor(toTable, toFieldId, "right"),
      alignment: "loop-right" as const,
    };
  }
  return {
    start: getFieldAnchor(fromTable, fromFieldId, "left"),
    end: getFieldAnchor(toTable, toFieldId, "left"),
    alignment: "loop-left" as const,
  };
}

/**
 * 라운딩 직각선(Orthogonal/Manhattan) 및 3차 베지어 곡선 경로 계산
 */
export function computeRelationPath(
  start: AnchorPoint,
  end: AnchorPoint,
  alignment: RelationAlignment,
  lineStyle: LineStyle
) {
  if (lineStyle === "orthogonal") {
    let midX: number;
    if (alignment === "horizontal-lr" || alignment === "horizontal-rl") {
      midX = (start.x + end.x) / 2;
    } else if (alignment === "loop-right") {
      midX = Math.max(start.x, end.x) + 36;
    } else {
      midX = Math.min(start.x, end.x) - 36;
    }

    const r = Math.min(
      8,
      Math.abs(midX - start.x) / 2,
      Math.abs(end.y - start.y) / 2
    );

    if (Math.abs(start.y - end.y) < 4) {
      return {
        pathD: `M ${start.x} ${start.y} L ${end.x} ${end.y}`,
        midX: (start.x + end.x) / 2,
        midY: start.y,
      };
    }

    const signX1 = midX > start.x ? 1 : -1;
    const signY1 = end.y > start.y ? 1 : -1;
    const signX2 = end.x > midX ? 1 : -1;

    const pathD = [
      `M ${start.x} ${start.y}`,
      `L ${midX - signX1 * r} ${start.y}`,
      `Q ${midX} ${start.y} ${midX} ${start.y + signY1 * r}`,
      `L ${midX} ${end.y - signY1 * r}`,
      `Q ${midX} ${end.y} ${midX + signX2 * r} ${end.y}`,
      `L ${end.x} ${end.y}`,
    ].join(" ");

    return {
      pathD,
      midX,
      midY: (start.y + end.y) / 2,
    };
  }

  const dx = Math.max(40, Math.abs(end.x - start.x) * 0.5);
  const cp1x = start.direction === "right" ? start.x + dx : start.x - dx;
  const cp2x = end.direction === "right" ? end.x + dx : end.x - dx;

  return {
    pathD: `M ${start.x} ${start.y} C ${cp1x} ${start.y}, ${cp2x} ${end.y}, ${end.x} ${end.y}`,
    midX: (start.x + end.x) / 2,
    midY: (start.y + end.y) / 2,
  };
}

/**
 * 실시간 드래그 관계선 가이드 경로 계산
 */
export function computeGuidePath(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  lineStyle: LineStyle
) {
  if (lineStyle === "orthogonal") {
    const midX = (startX + endX) / 2;
    const r = Math.min(
      8,
      Math.abs(midX - startX) / 2,
      Math.abs(endY - startY) / 2
    );
    const signX1 = midX > startX ? 1 : -1;
    const signY1 = endY > startY ? 1 : -1;
    const signX2 = endX > midX ? 1 : -1;

    if (Math.abs(startY - endY) < 4) {
      return `M ${startX} ${startY} L ${endX} ${endY}`;
    }

    return [
      `M ${startX} ${startY}`,
      `L ${midX - signX1 * r} ${startY}`,
      `Q ${midX} ${startY} ${midX} ${startY + signY1 * r}`,
      `L ${midX} ${endY - signY1 * r}`,
      `Q ${midX} ${endY} ${midX + signX2 * r} ${endY}`,
      `L ${endX} ${endY}`,
    ].join(" ");
  }

  const dx = Math.max(30, Math.abs(endX - startX) * 0.5);
  return `M ${startX} ${startY} C ${startX + dx} ${startY}, ${endX - dx} ${endY}, ${endX} ${endY}`;
}
