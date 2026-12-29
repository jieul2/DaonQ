"use client";

import { Trophy, X, ListOrdered } from "lucide-react";
import { ScrollArea } from "@/components/ui/ScrollArea";
import { QuestionItem } from "@/lib/questionsClient";

interface ExamQuickNavModalProps {
  isOpen: boolean;
  displayQuestions: QuestionItem[];
  results: Record<string, boolean>;
  accuracy: number;
  answeredCount: number;
  correctCount: number;
  onClose: () => void;
  onJumpToQuestion: (qId: string) => void;
}

/**
 * 모바일/태블릿(xl 미만) 문제 번호 바로가기 팝업 모달
 */
export function ExamQuickNavModal({
  isOpen,
  displayQuestions,
  results,
  accuracy,
  answeredCount,
  correctCount,
  onClose,
  onJumpToQuestion,
}: ExamQuickNavModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 xl:hidden flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-surface-container-lowest border border-outline-variant rounded-t-xl sm:rounded-lg w-full max-w-lg max-h-[85vh] p-5 shadow-md flex flex-col gap-4 animate-in slide-in-from-bottom duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 상단 헤더 & 정답률 */}
        <div className="flex items-center justify-between border-b border-outline-variant pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <ListOrdered size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-on-surface">문제 번호 바로가기</h3>
              <span className="text-[11px] text-on-surface-variant font-mono">
                총 {displayQuestions.length}문항 중 {answeredCount}문제 완료
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-container-low border border-outline-variant">
              <Trophy size={13} className="text-primary" />
              <span className="text-xs font-bold text-primary font-mono">{accuracy}%</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
              title="닫기"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* 정답률 프로그레스 바 */}
        <div className="space-y-1.5 bg-surface-container-low p-3 rounded-xl border border-outline-variant">
          <div className="flex justify-between items-center text-xs font-medium text-on-surface-variant">
            <span>실시간 풀이 현황</span>
            <span className="font-bold text-primary">
              정답 {correctCount} / 오답 {answeredCount - correctCount}
            </span>
          </div>
          <div className="w-full h-2 bg-surface-container-highest rounded-full overflow-hidden">
            <div
              className="h-full bg-primary transition-[color,background-color,border-color,opacity,transform] duration-300 rounded-full"
              style={{ width: `${accuracy}%` }}
            />
          </div>
        </div>

        {/* 문제 번호 그리드 */}
        <div className="space-y-2">
          <span className="text-xs font-bold text-on-surface-variant block">
            문제를 선택하면 해당 위치로 바로 이동합니다
          </span>
          <ScrollArea orientation="vertical" maxHeight="300px" className="pr-1">
            <ul className="grid grid-cols-5 sm:grid-cols-6 gap-2">
              {displayQuestions.map((q, idx) => {
                const isSubmitted = results[q._id] !== undefined;
                const isCorrect = results[q._id];
                let btnClass =
                  "bg-surface-container-low hover:bg-surface-container text-on-surface border border-outline-variant";
                if (isSubmitted) {
                  btnClass = isCorrect
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 font-bold ring-1 ring-emerald-500/50"
                    : "bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30 font-bold ring-1 ring-red-500/50";
                }
                return (
                  <li key={q._id} className="shrink-0 relative">
                    <button
                      type="button"
                      onClick={() => {
                        onJumpToQuestion(q._id);
                        onClose();
                      }}
                      className={`w-full aspect-square flex items-center justify-center rounded-xl text-xs sm:text-sm font-bold transition-[color,background-color,border-color,opacity,transform] shadow-2xs ${btnClass} cursor-pointer active:scale-95 relative`}
                    >
                      {idx + 1}
                    </button>
                  </li>
                );
              })}
            </ul>
          </ScrollArea>
        </div>

        {/* 하단 닫기 버튼 */}
        <div className="pt-2 border-t border-outline-variant flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-bold transition-colors cursor-pointer"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}
