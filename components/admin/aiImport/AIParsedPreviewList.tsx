"use client";

import React from "react";
import { AlertCircle, CheckCircle2, HelpCircle, Layers, Lightbulb } from "lucide-react";
import type { AIParsedQuestion } from "./types";
import { OPTION_CIRCLE_SYMBOLS } from "./parseQuestions";

interface AIParsedPreviewListProps {
  parsedQuestions: AIParsedQuestion[];
}

export function AIParsedPreviewList({ parsedQuestions }: AIParsedPreviewListProps) {
  const validCount = parsedQuestions.filter((q) => q.isValid).length;

  return (
    <div className="space-y-3 pt-2 border-t border-outline-variant/60">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h4 className="font-bold text-xs sm:text-sm text-on-surface flex items-center gap-1.5">
            <Layers size={15} className="text-primary" />
            <span>추출된 문항 정합성 미리보기</span>
          </h4>
          {parsedQuestions.length > 0 && (
            <span className="ui-badge px-2 py-0.5 rounded-full bg-primary/10 text-primary font-mono text-[11px] font-bold">
              총 {parsedQuestions.length}문항 (검증 통과 {validCount}개)
            </span>
          )}
        </div>
      </div>

      {parsedQuestions.length === 0 ? (
        <div className="py-12 px-4 rounded-xl bg-surface-container-low/40 border border-dashed border-outline-variant text-center space-y-1.5">
          <HelpCircle size={22} className="mx-auto text-on-surface-variant/60" />
          <p className="font-bold text-xs text-on-surface">분석된 문항이 없습니다</p>
          <p className="ui-caption text-on-surface-variant font-light max-w-sm mx-auto">
            상단에 시험지 텍스트를 입력하고 <strong>[AI 문항 분석 및 파싱하기]</strong> 버튼을 누르면 번호별(1번, 2번, 3번...) 카드 미리보기가 생성됩니다.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {parsedQuestions.map((q) => (
            <div
              key={q.questionNumber}
              className="p-4 rounded-xl bg-surface-container-low border border-outline-variant space-y-3 shadow-2xs hover:border-primary/40 transition-colors"
            >
              {/* 카드 상단 번호 & 상태 뱃지 */}
              <div className="flex items-center justify-between pb-2 border-b border-outline-variant/60 text-xs">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-md bg-primary text-on-primary font-bold font-mono text-xs">
                    {q.questionNumber}번 문항
                  </span>
                  <span className="ui-badge px-2 py-0.5 rounded bg-surface-container text-on-surface-variant font-mono">
                    {q.subject} · {q.examType}
                  </span>
                </div>

                {q.isValid ? (
                  <span className="flex items-center gap-1 text-[11px] font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-full border border-primary/20">
                    <CheckCircle2 size={12} /> 파싱 검증 완료
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-[11px] font-semibold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                    <AlertCircle size={12} /> 보기 확인 필요
                  </span>
                )}
              </div>

              {/* 문제 지문 */}
              <p className="text-xs sm:text-sm font-semibold text-on-surface leading-relaxed">
                {q.questionText}
              </p>

              {/* 보기 1~4번 (정답 강조) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {q.options.map((opt, optIdx) => {
                  const optNumber = optIdx + 1;
                  const isCorrect = q.correctAnswer === optNumber;

                  return (
                    <div
                      key={optIdx}
                      className={`p-2.5 rounded-lg border flex items-center justify-between gap-2 transition-[color,background-color,border-color,opacity,transform] ${
                        isCorrect
                          ? "bg-primary/10 border-primary text-primary font-bold shadow-2xs"
                          : "bg-surface-container-lowest border-outline-variant/60 text-on-surface"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-bold text-xs shrink-0">
                          {OPTION_CIRCLE_SYMBOLS[optIdx] || `${optNumber}.`}
                        </span>
                        <span className="truncate">{opt}</span>
                      </div>
                      {isCorrect && (
                        <span className="ui-badge text-[10px] px-1.5 py-0.2 rounded-md bg-primary text-on-primary shrink-0 font-bold">
                          정답
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* 해설 박스 */}
              {q.explanation && (
                <div className="p-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/60 text-xs text-on-surface-variant flex items-start gap-1.5">
                  <span className="font-bold text-primary shrink-0 inline-flex items-center gap-1">
                    <Lightbulb size={12} />
                    해설:
                  </span>
                  <span className="leading-relaxed">{q.explanation}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
