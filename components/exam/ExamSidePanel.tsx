"use client";

import { Trophy, X } from "lucide-react";
import { ScrollArea } from "@/components/ui/ScrollArea";
import { QuestionItem } from "@/lib/questionsClient";

interface ExamSidePanelProps {
  displayQuestions: QuestionItem[];
  results: Record<string, boolean>;
  accuracy: number;
  answeredCount: number;
  correctCount: number;
  onClose: () => void;
  onJumpToQuestion: (qId: string) => void;
}

/**
 * 실시간 정답률 및 문제 바로가기 우측 고정 사이드 패널 (xl 이상 대화면 전용)
 */
export function ExamSidePanel({
  displayQuestions,
  results,
  accuracy,
  answeredCount,
  correctCount,
  onClose,
  onJumpToQuestion,
}: ExamSidePanelProps) {
  return (
    <aside className="hidden xl:flex xl:w-72 bg-surface-container-lowest border border-outline-variant rounded-lg shadow-xs p-4 sm:p-5 flex-col gap-4 shrink-0 sticky top-6">
      {/* 상단 성적 위젯 */}
      <div className="bg-surface-container-low border border-outline-variant rounded-xl p-4 flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-on-surface">
            <Trophy size={16} className="text-primary" />
            <span>실시간 정답률</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-xl font-bold text-primary font-mono">{accuracy}%</span>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
              title="패널 닫기"
            >
              <X size={14} />
            </button>
          </div>
        </div>

        {/* 프로그레스 바 */}
        <div className="w-full h-2 bg-surface-container-highest rounded-full overflow-hidden">
          <div
            className="h-full bg-primary transition-[color,background-color,border-color,opacity,transform] duration-300 rounded-full"
            style={{ width: `${accuracy}%` }}
          />
        </div>

        <div className="flex justify-between items-center text-[11px] text-on-surface-variant font-medium pt-1">
          <span>
            푼 문제: {answeredCount} / {displayQuestions.length}
          </span>
          <span className="font-bold text-primary">{correctCount}개 정답</span>
        </div>
      </div>

      {/* 문제 바로가기 번호 그리드 */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-bold text-on-surface-variant px-1">
          <span>문제 번호 바로가기</span>
          <span className="text-[11px] font-mono">총 {displayQuestions.length}문항</span>
        </div>

        <ScrollArea orientation="vertical" maxHeight="320px" className="pr-1">
          <ul className="grid grid-cols-5 gap-1.5">
            {displayQuestions.map((q, idx) => {
              const isSubmitted = results[q._id] !== undefined;
              const isCorrect = results[q._id];
              let btnClass =
                "bg-surface-container-low hover:bg-surface-container text-on-surface border border-outline-variant";
              if (isSubmitted) {
                btnClass = isCorrect
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 font-bold"
                  : "bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30 font-bold ring-1 ring-red-500/30";
              }
              return (
                <li key={q._id} className="shrink-0 relative">
                  <button
                    type="button"
                    onClick={() => onJumpToQuestion(q._id)}
                    className={`w-full aspect-square flex items-center justify-center rounded-xl text-xs font-bold transition-[color,background-color,border-color,opacity,transform] shadow-2xs ${btnClass} cursor-pointer relative`}
                  >
                    {idx + 1}
                  </button>
                </li>
              );
            })}
          </ul>
        </ScrollArea>
      </div>
    </aside>
  );
}
