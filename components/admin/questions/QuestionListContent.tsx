"use client";

import type { MouseEvent as ReactMouseEvent } from "react";
import { Code, Layers, Loader2, RotateCcw, Trash2 } from "lucide-react";
import type { QuestionItem, ViewMode } from "./types";

interface QuestionListContentProps {
  questions: QuestionItem[];
  isLoading: boolean;
  viewMode: ViewMode;
  showQuestionId: boolean;
  showCardActiveButtons: boolean;
  onEdit: (q: QuestionItem) => void;
  onToggleActive: (e: ReactMouseEvent, q: QuestionItem) => void;
  onResetHistory: (id: string) => void;
  onDelete: (id: string) => void;
}

export function QuestionListContent({
  questions,
  isLoading,
  viewMode,
  showQuestionId,
  showCardActiveButtons,
  onEdit,
  onToggleActive,
  onResetHistory,
  onDelete,
}: QuestionListContentProps) {
  if (isLoading) {
    return (
      <div className="min-h-[320px] flex flex-col items-center justify-center gap-3 text-center py-16">
        <Loader2 size={28} className="animate-spin text-primary" />
        <span className="text-sm font-semibold text-on-surface">문제를 불러오는 중...</span>
        <span className="ui-caption">잠시만 기다려주세요</span>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="min-h-[260px] flex flex-col items-center justify-center gap-2 text-center py-16">
        <Layers size={28} className="opacity-40 text-primary" />
        <p className="text-sm font-semibold text-on-surface">조건에 맞는 문제가 없습니다.</p>
        <p className="ui-caption">다른 과목이나 회차 필터를 선택해보세요.</p>
      </div>
    );
  }

  if (viewMode === "card") {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 pb-2">
        {questions.map((q) => {
          const attemptCount = q.history?.length || 0;
          const correctCount = q.history?.filter((h) => h.isCorrect).length || 0;
          const isItemActive = q.isActive ?? true;
          const accuracy = attemptCount > 0 ? Math.round((correctCount / attemptCount) * 100) : 0;

          return (
            <div
              key={q._id}
              onClick={() => onEdit(q)}
              className={`flex flex-col justify-between p-3.5 rounded-lg border transition-colors group cursor-pointer ${
                isItemActive
                  ? "bg-surface-container-low border-outline-variant hover:border-primary/50"
                  : "bg-surface-container-low/50 border-error/30 opacity-60"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-1.5 mb-2">
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="text-[10px] font-semibold bg-primary/10 text-primary border border-primary/20 px-1.5 py-0.5 rounded">
                      {q.subject}
                    </span>
                    <span className="text-[10px] bg-surface-container text-on-surface-variant border border-outline-variant px-1.5 py-0.5 rounded font-medium">
                      {q.examType}
                    </span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded font-semibold border ${
                        q.questionType === "multiple-choice"
                          ? "bg-primary/10 text-primary border-primary/20"
                          : "bg-secondary/10 text-secondary border-secondary/20"
                      }`}
                    >
                      {q.questionType === "multiple-choice" ? "객관식" : "단답형"}
                    </span>
                  </div>

                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded font-semibold border shrink-0 ${
                      isItemActive
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                        : "bg-error/10 text-error border-error/20"
                    }`}
                  >
                    {isItemActive ? "활성" : "비활성"}
                  </span>
                </div>

                <div className="text-xs sm:text-sm font-semibold text-on-surface line-clamp-2 mb-2 group-hover:text-primary transition-colors">
                  <span className="text-primary mr-1.5 font-mono">#{q.questionNumber}</span>
                  {q.title}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 mb-2 text-[11px] text-on-surface-variant">
                  {q.codeSnippet && (
                    <span className="inline-flex items-center gap-1 bg-surface-container px-1.5 py-0.5 rounded text-[10px] text-on-surface-variant font-mono border border-outline-variant">
                      <Code size={11} /> 코드
                    </span>
                  )}
                  {q.questionType === "multiple-choice" && q.options && (
                    <span className="bg-surface-container px-1.5 py-0.5 rounded text-[10px] border border-outline-variant">
                      보기 {q.options.filter(Boolean).length}개
                    </span>
                  )}
                  {showQuestionId && (
                    <span className="text-[10px] font-mono bg-surface-container text-on-surface-variant px-1.5 py-0.5 rounded truncate max-w-[140px] border border-outline-variant">
                      ID: {q._id}
                    </span>
                  )}
                </div>
              </div>

              <div
                className="pt-2 border-t border-outline-variant flex items-center justify-between gap-2"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="text-[11px] text-on-surface-variant">
                  <span>
                    풀이 <strong className="text-on-surface">{attemptCount}</strong>회
                  </span>
                  {attemptCount > 0 && (
                    <span className="ml-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                      ({accuracy}%)
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  {showCardActiveButtons && (
                    <button
                      type="button"
                      onClick={(e) => onToggleActive(e, q)}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold transition-colors cursor-pointer border ${
                        isItemActive
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20"
                          : "bg-error/10 text-error border-error/20 hover:bg-error/20"
                      }`}
                      title="문제 활성화/비활성화 토글"
                    >
                      {isItemActive ? "ON" : "OFF"}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onResetHistory(q._id)}
                    className="p-1 bg-surface-container text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high rounded transition-colors cursor-pointer border border-outline-variant"
                    title="풀이 기록 초기화"
                  >
                    <RotateCcw size={13} />
                  </button>

                  <button
                    type="button"
                    onClick={() => onDelete(q._id)}
                    className="p-1 bg-error/10 text-error hover:bg-error hover:text-on-error rounded transition-colors cursor-pointer border border-error/20"
                    title="삭제"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-2 pb-2">
      {questions.map((q) => {
        const attemptCount = q.history?.length || 0;
        const correctCount = q.history?.filter((h) => h.isCorrect).length || 0;
        const isItemActive = q.isActive ?? true;

        return (
          <div
            key={q._id}
            onClick={() => onEdit(q)}
            className={`flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-lg border transition-colors cursor-pointer gap-2.5 ${
              isItemActive
                ? "bg-surface-container-low border-outline-variant hover:border-primary/50"
                : "bg-surface-container-low/50 border-error/30 opacity-60"
            }`}
          >
            <div className="overflow-hidden pr-2 flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 mb-1">
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded font-semibold border ${
                    q.questionType === "multiple-choice"
                      ? "bg-primary/10 text-primary border-primary/20"
                      : "bg-secondary/10 text-secondary border-secondary/20"
                  }`}
                >
                  {q.questionType === "multiple-choice" ? "객관식" : "단답형"}
                </span>
                <span className="text-[10px] bg-surface-container text-on-surface-variant border border-outline-variant px-1.5 py-0.5 rounded font-medium">
                  {q.examType}
                </span>
                <span className="text-[10px] text-primary font-semibold">{q.subject}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded font-semibold border ${
                    isItemActive
                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                      : "bg-error/10 text-error border-error/20"
                  }`}
                >
                  {isItemActive ? "활성" : "비활성"}
                </span>
                {showQuestionId && (
                  <span className="text-[10px] font-mono bg-surface-container text-on-surface-variant border border-outline-variant px-1.5 py-0.5 rounded truncate">
                    ID: {q._id}
                  </span>
                )}
              </div>
              <div className="text-xs sm:text-sm font-semibold text-on-surface truncate mb-0.5">
                <span className="text-primary mr-1.5 font-mono">#{q.questionNumber}</span>
                {q.title}
              </div>
              <div className="text-[11px] text-on-surface-variant">
                누적 풀이: <span className="font-bold text-on-surface">{attemptCount}</span>번 (정답{" "}
                <span className="text-emerald-600 dark:text-emerald-400">{correctCount}</span>번)
              </div>
            </div>

            <div
              className="flex items-center gap-1.5 shrink-0 self-end sm:self-center"
              onClick={(e) => e.stopPropagation()}
            >
              {showCardActiveButtons && (
                <button
                  type="button"
                  onClick={(e) => onToggleActive(e, q)}
                  className={`px-2 py-1 rounded text-xs font-bold transition-colors cursor-pointer border ${
                    isItemActive
                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20"
                      : "bg-error/10 text-error border-error/20 hover:bg-error/20"
                  }`}
                  title="이 문제 활성화 여부 변경"
                >
                  {isItemActive ? "ON" : "OFF"}
                </button>
              )}

              <button
                type="button"
                onClick={() => onResetHistory(q._id)}
                className="p-1.5 bg-surface-container text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high rounded transition-colors cursor-pointer border border-outline-variant"
                title="풀이 기록 초기화"
              >
                <RotateCcw size={14} />
              </button>
              <button
                type="button"
                onClick={() => onDelete(q._id)}
                className="p-1.5 bg-error/10 text-error hover:bg-error hover:text-on-error rounded transition-colors cursor-pointer border border-error/20"
                title="삭제"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
