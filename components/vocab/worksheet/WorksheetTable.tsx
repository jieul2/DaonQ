"use client";

import React from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { gradeVocabAnswer } from "@/lib/vocab/grader";
import { HandwritingPad } from "./HandwritingPad";
import type { VocabWorksheetItem } from "../types";

interface WorksheetTableProps {
  items: VocabWorksheetItem[];
  inputType: "keyboard" | "handwriting";
  graded: boolean;
  onCanvasChange: (index: number, dataUrl: string | null) => void;
  onItemsChange: (updater: (prev: VocabWorksheetItem[]) => VocabWorksheetItem[]) => void;
  onRowContextMenu: (e: React.MouseEvent, item: VocabWorksheetItem) => void;
}

export function WorksheetTable({
  items,
  inputType,
  graded,
  onCanvasChange,
  onItemsChange,
  onRowContextMenu,
}: WorksheetTableProps) {
  return (
    <div className="rounded-xl border border-outline-variant bg-surface-container-lowest overflow-x-auto">
      <table className="w-full text-left border-collapse text-xs sm:text-sm">
        <thead>
          <tr className="bg-surface-container-low border-b border-outline-variant text-on-surface-variant text-xs">
            <th className="py-2.5 px-3 w-12 text-center font-semibold">No.</th>
            <th className="py-2.5 px-3 w-[38%] font-semibold">영어 단어 / 숙어</th>
            <th className="py-2.5 px-3 w-[44%] font-semibold">뜻</th>
            {graded && <th className="py-2.5 px-3 w-16 text-center font-semibold">채점</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-outline-variant">
          {items.map((it, idx) => {
            const isTermBlank = it.promptSide === "meaning";
            const renderBlank = (expected: string, answerSide: "term" | "meaning") => (
              <div className="space-y-1.5">
                {inputType === "handwriting" && !graded ? (
                  <HandwritingPad onChangeDataUrl={(url) => onCanvasChange(it.index, url)} />
                ) : (
                  <input
                    type="text"
                    value={it.userAnswer || ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      onItemsChange((prev) =>
                        prev.map((row, rIdx) => {
                          if (rIdx !== idx) return row;
                          return {
                            ...row,
                            userAnswer: val,
                            ...(graded
                              ? { isCorrect: gradeVocabAnswer(val, expected, answerSide) }
                              : {}),
                          };
                        })
                      );
                    }}
                    placeholder={answerSide === "term" ? "영어 단어/숙어 입력" : "뜻 입력"}
                    className={`w-full px-3 py-2 rounded-md border text-xs sm:text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                      graded
                        ? it.isCorrect
                          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                          : "border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400"
                        : "border-outline-variant bg-surface-container-low text-on-surface focus:border-primary"
                    }`}
                  />
                )}
                {graded && !it.isCorrect && (
                  <div className="text-[11px] text-on-surface-variant">
                    정답: <span className="font-semibold text-on-surface">{expected}</span>
                  </div>
                )}
              </div>
            );

            return (
              <tr key={it.index} onContextMenu={(e) => onRowContextMenu(e, it)}>
                <td className="py-2.5 px-3 text-center font-mono text-xs text-on-surface-variant align-top pt-4">
                  {it.index}
                </td>
                <td className="py-2.5 px-3 align-top">
                  {isTermBlank ? (
                    renderBlank(it.term, "term")
                  ) : (
                    <div className="font-semibold text-on-surface pt-1.5">{it.term}</div>
                  )}
                </td>
                <td className="py-2.5 px-3 align-top">
                  {!isTermBlank ? (
                    renderBlank(it.meaning, "meaning")
                  ) : (
                    <div className="text-on-surface pt-1.5">{it.meaning}</div>
                  )}
                </td>
                {graded && (
                  <td className="py-2.5 px-3 text-center align-top pt-3">
                    <button
                      type="button"
                      onClick={() =>
                        onItemsChange((prev) =>
                          prev.map((row, rIdx) =>
                            rIdx === idx ? { ...row, isCorrect: !row.isCorrect } : row
                          )
                        )
                      }
                      className={`p-1 rounded cursor-pointer ${
                        it.isCorrect
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-red-600 dark:text-red-400"
                      }`}
                      title="클릭하여 정/오답 수동 변경"
                    >
                      {it.isCorrect ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                    </button>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
