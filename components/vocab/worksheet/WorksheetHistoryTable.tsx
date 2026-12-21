"use client";

import React from "react";
import { Trash2 } from "lucide-react";
import { downloadWorksheetAsPng } from "./exportWorksheetImage";
import type { VocabWorksheetDoc } from "../types";

interface WorksheetHistoryTableProps {
  worksheets: VocabWorksheetDoc[];
  onOpenWorksheet: (w: VocabWorksheetDoc) => void;
  onDeleteWorksheet: (id: string) => void;
}

export function WorksheetHistoryTable({
  worksheets,
  onOpenWorksheet,
  onDeleteWorksheet,
}: WorksheetHistoryTableProps) {
  return (
    <div className="rounded-xl border border-outline-variant bg-surface-container-lowest overflow-x-auto">
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="bg-surface-container-low border-b border-outline-variant text-on-surface-variant">
            <th className="py-2.5 px-3 font-semibold">코드</th>
            <th className="py-2.5 px-3 font-semibold">유형</th>
            <th className="py-2.5 px-3 font-semibold">문항 수</th>
            <th className="py-2.5 px-3 font-semibold">점수</th>
            <th className="py-2.5 px-3 font-semibold">생성일</th>
            <th className="py-2.5 px-3 text-right font-semibold">관리</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-outline-variant">
          {worksheets.length === 0 ? (
            <tr>
              <td colSpan={6} className="py-10 text-center ui-caption text-on-surface-variant">
                저장된 시험지가 없습니다. 빈칸 풀기에서 채점하거나 이미지/PDF로 내보내 보세요.
              </td>
            </tr>
          ) : (
            worksheets.map((w) => (
              <tr key={w._id} className="hover:bg-surface-container-low/60">
                <td className="py-2.5 px-3 font-mono font-semibold text-primary">{w.sheetCode}</td>
                <td className="py-2.5 px-3 text-on-surface">
                  {w.mode === "en_to_ko" ? "영 → 한" : w.mode === "ko_to_en" ? "한 → 영" : "혼합"}
                </td>
                <td className="py-2.5 px-3 font-mono">{w.items.length}개</td>
                <td className="py-2.5 px-3 font-semibold text-on-surface">
                  {w.score ? `${w.score.correct}/${w.score.total} (${w.score.accuracy}%)` : "미채점"}
                </td>
                <td className="py-2.5 px-3 font-mono text-on-surface-variant">
                  {w.createdAt ? new Date(w.createdAt).toLocaleDateString() : "-"}
                </td>
                <td className="py-2.5 px-3 text-right space-x-1 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => onOpenWorksheet(w)}
                    className="px-2 py-1 rounded border border-outline-variant hover:bg-surface-container text-on-surface cursor-pointer"
                  >
                    열기
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadWorksheetAsPng({
                        setTitle: w.setTitle,
                        sheetCode: w.sheetCode,
                        items: w.items,
                      })
                    }
                    className="px-2 py-1 rounded border border-outline-variant hover:bg-surface-container text-on-surface cursor-pointer"
                  >
                    PNG
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteWorksheet(w._id)}
                    className="p-1 rounded text-on-surface-variant hover:text-destructive cursor-pointer align-middle"
                    aria-label="삭제"
                  >
                    <Trash2 size={13} />
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
