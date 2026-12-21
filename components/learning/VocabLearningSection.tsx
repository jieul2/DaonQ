"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export interface VocabStatItem {
  setId: string;
  setTitle: string;
  totalEntries: number;
  mastered: number;
  studied: number;
  worksheetCount: number;
  accuracy: number | null;
}

interface VocabLearningSectionProps {
  totalMastered: number;
  totalWorksheetsGraded: number;
  vocabAccuracy: number;
  vocabStats: VocabStatItem[];
}

export function VocabLearningSection({
  totalMastered,
  totalWorksheetsGraded,
  vocabAccuracy,
  vocabStats,
}: VocabLearningSectionProps) {
  return (
    <section className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 sm:px-5 py-3.5 border-b border-outline-variant">
        <h2 className="ui-section-title text-on-surface">암기장 학습 현황</h2>

        <div className="flex items-center gap-3 flex-wrap text-xs text-on-surface-variant">
          <span>
            암기완료 <strong className="text-on-surface font-mono">{totalMastered}</strong>개
          </span>
          <span>
            채점 <strong className="text-on-surface font-mono">{totalWorksheetsGraded}</strong>회
          </span>
          {totalWorksheetsGraded > 0 && (
            <span>
              정답률 <strong className="text-on-surface font-mono">{vocabAccuracy}%</strong>
            </span>
          )}
          <Link
            href="/vocab"
            className="font-medium text-primary hover:underline inline-flex items-center gap-1"
          >
            <span>암기장 이동</span>
            <ArrowRight size={12} />
          </Link>
        </div>
      </div>

      {vocabStats.length === 0 ? (
        <div className="px-5 py-10 text-center ui-caption text-on-surface-variant">
          아직 암기장 학습 이력이 없습니다.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low/60 text-xs text-on-surface-variant">
                <th className="py-2.5 px-4 sm:px-5 font-medium">단어장</th>
                <th className="py-2.5 px-3 font-medium w-[34%]">암기 진행률</th>
                <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">시험지</th>
                <th className="py-2.5 px-4 sm:px-5 font-medium text-right whitespace-nowrap">정답률</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {vocabStats.map((item) => {
                const pct =
                  item.totalEntries > 0
                    ? Math.min(100, Math.round((item.mastered / item.totalEntries) * 100))
                    : 0;
                return (
                  <tr
                    key={item.setId}
                    className="hover:bg-surface-container-low/50 transition-colors"
                  >
                    <td className="py-3 px-4 sm:px-5">
                      <Link
                        href={`/vocab?id=${item.setId}`}
                        className="font-semibold text-on-surface hover:text-primary transition-colors"
                      >
                        {item.setTitle}
                      </Link>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex-1 h-1.5 rounded-full bg-surface-container overflow-hidden">
                          <div
                            style={{ width: `${pct}%` }}
                            className={`h-full rounded-full ${
                              pct >= 80 ? "bg-emerald-500" : "bg-primary"
                            }`}
                          />
                        </div>
                        <span className="text-[11px] font-mono tabular-nums text-on-surface-variant whitespace-nowrap">
                          {item.mastered}/{item.totalEntries}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-xs text-on-surface-variant whitespace-nowrap">
                      {item.worksheetCount}회
                    </td>
                    <td className="py-3 px-4 sm:px-5 text-right font-mono text-xs whitespace-nowrap">
                      {item.accuracy === null ? (
                        <span className="text-on-surface-variant">-</span>
                      ) : (
                        <span
                          className={
                            item.accuracy >= 80
                              ? "font-semibold text-emerald-700 dark:text-emerald-400"
                              : item.accuracy >= 60
                              ? "font-semibold text-on-surface"
                              : "font-semibold text-red-600 dark:text-red-400"
                          }
                        >
                          {item.accuracy}%
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
