import type { ErdTable } from "./types";

export function computeErdAutoLayout(tables: ErdTable[]): ErdTable[] {
  if (tables.length === 0) return tables;
  const COLS = Math.min(3, Math.max(2, Math.ceil(Math.sqrt(tables.length))));
  const PADDING_X = 140;
  const PADDING_Y = 100;
  const START_X = 80;
  const START_Y = 80;

  const rowMaxHeights: number[] = [];
  tables.forEach((t, idx) => {
    const row = Math.floor(idx / COLS);
    const estHeight = 52 + Math.max(1, t.fields.length) * 38 + 56;
    rowMaxHeights[row] = Math.max(rowMaxHeights[row] || 0, estHeight);
  });

  const rowYPositions: number[] = [START_Y];
  for (let r = 0; r < rowMaxHeights.length - 1; r++) {
    rowYPositions.push(rowYPositions[r] + rowMaxHeights[r] + PADDING_Y);
  }

  const colWidth = 310 + PADDING_X;

  return tables.map((t, idx) => {
    const col = idx % COLS;
    const row = Math.floor(idx / COLS);
    return {
      ...t,
      x: START_X + col * colWidth,
      y: rowYPositions[row],
    };
  });
}
