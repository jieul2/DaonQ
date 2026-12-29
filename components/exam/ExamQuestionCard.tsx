"use client";

import type { ChangeEvent } from "react";
import { CheckCircle, XCircle, Info, AlertCircle, Maximize2 } from "lucide-react";
import { MarkdownRenderer } from "@/components/common/MarkdownRenderer";
import { QuestionItem } from "@/lib/questionsClient";
import { toast } from "@/lib/toast";
import { ShuffledOptionEntry } from "./types";

interface ExamQuestionCardProps {
  question: QuestionItem;
  index: number;
  totalCount: number;
  currentTheme?: string;
  userAnswer: string;
  isSubmitted: boolean;
  isCorrect?: boolean;
  isExplanationShown: boolean;
  isHistoryOpen: boolean;
  shuffledEntry?: ShuffledOptionEntry;
  onToggleHistory: (qId: string) => void;
  onOptionSelect: (qId: string, optionNumber: string) => void;
  onOptionDoubleClick: (qId: string, question: QuestionItem, optionNumber: string) => void;
  onTextChange: (qId: string, e: ChangeEvent<HTMLInputElement>) => void;
  onSubmit: (qId: string, question: QuestionItem, explicitAnswer?: string) => void;
  onZoomImage: (url: string) => void;
  onOpenReport: (question: QuestionItem) => void;
}

export function ExamQuestionCard({
  question: q,
  index: idx,
  totalCount,
  currentTheme,
  userAnswer,
  isSubmitted,
  isCorrect,
  isExplanationShown,
  isHistoryOpen,
  shuffledEntry,
  onToggleHistory,
  onOptionSelect,
  onOptionDoubleClick,
  onTextChange,
  onSubmit,
  onZoomImage,
  onOpenReport,
}: ExamQuestionCardProps) {
  const currentOptions = shuffledEntry?.options || q.options;
  const activeCorrectAnswer: string[] | string =
    shuffledEntry?.newCorrectAnswer ?? q.correctAnswer;

  const isMultipleChoice =
    q.questionType === "multiple-choice" ||
    (Array.isArray(currentOptions) &&
      currentOptions.length > 0 &&
      currentOptions[0] !== "");

  const attemptCount = q.history?.length || 0;
  const correctHistoryCount = q.history?.filter((h) => h.isCorrect).length || 0;

  return (
    <div
      id={`question-${q._id}`}
      className="bg-surface-container-lowest rounded-lg border border-outline-variant overflow-hidden shadow-xs"
    >
      {/* 카드 상단 배지 헤더 */}
      <div className="bg-surface-container-low px-3.5 sm:px-5 py-2.5 sm:py-3 text-on-surface text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 border-b border-outline-variant flex-wrap">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 break-words min-w-0">
          <span className="bg-primary/10 text-primary border border-primary/20 px-2 py-0.5 rounded-md text-[11px] font-bold shrink-0">
            기출
          </span>
          <span className="font-bold text-on-surface truncate">{q.examType}</span>
          <span className="opacity-30 hidden sm:inline">•</span>
          <span className="text-on-surface-variant font-medium truncate">{q.subject}</span>
        </div>

        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => onToggleHistory(q._id)}
            className="flex items-center gap-1.5 text-on-surface-variant text-[11px] sm:text-xs bg-surface-container-lowest px-2.5 sm:px-3 py-1 rounded-xl shadow-2xs border border-outline-variant cursor-pointer font-bold transition-colors hover:text-on-surface"
          >
            <span>
              Q. {idx + 1} / {totalCount}
            </span>
            <Info size={13} className="text-primary" />
          </button>

          <div
            className={`absolute right-0 top-full mt-2 w-52 bg-surface-container-lowest text-on-surface text-xs rounded-xl p-3.5 transition-[color,background-color,border-color,opacity,transform] z-50 shadow-md border border-outline-variant ${
              isHistoryOpen ? "opacity-100 visible" : "opacity-0 invisible pointer-events-none"
            }`}
          >
            <div className="font-bold mb-2 border-b border-outline-variant pb-1.5 flex justify-between items-center text-primary">
              <span>나의 풀이 기록</span>
              <span>({attemptCount}회)</span>
            </div>
            <div className="flex justify-between mb-1">
              <span className="text-on-surface-variant">누적 정답:</span>
              <span className="text-emerald-500 font-bold">{correctHistoryCount}회</span>
            </div>
            <div className="flex justify-between mb-2">
              <span className="text-on-surface-variant">누적 오답:</span>
              <span className="text-red-600 dark:text-red-400 font-bold">
                {attemptCount - correctHistoryCount}회
              </span>
            </div>

            {q.history && q.history.length > 0 ? (
              <div className="space-y-1 mt-2 border-t border-outline-variant pt-2 max-h-32 overflow-y-auto scrollbar-thin">
                {q.history.map((h, i) => (
                  <div
                    key={i}
                    className="flex justify-between text-[11px] text-on-surface-variant"
                  >
                    <span>{i + 1}회차:</span>
                    <span
                      className={
                        h.isCorrect
                          ? "text-emerald-500 font-bold"
                          : "text-red-600 dark:text-red-400 font-bold"
                      }
                    >
                      {h.isCorrect ? "정답" : "오답"}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-[11px] text-on-surface-variant italic text-center mt-1">
                아직 풀이 기록이 없습니다.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 본문 문제 영역 */}
      <div className="p-5 sm:p-6 md:p-8">
        <div className="flex gap-3 sm:gap-4 mb-4 sm:mb-6 items-start">
          <span
            onDoubleClick={(e) => {
              e.preventDefault();
              if (!isSubmitted) {
                if (userAnswer && userAnswer.trim() !== "") {
                  onSubmit(q._id, q);
                } else {
                  toast.info("먼저 보기를 선택해주세요.");
                }
              }
            }}
            title={
              !isSubmitted
                ? userAnswer
                  ? "더블클릭: 즉시 정답 확인"
                  : "더블클릭으로 정답 확인 (보기를 먼저 선택해주세요)"
                : "문제 번호"
            }
            className="font-bold text-xl sm:text-2xl text-primary shrink-0 select-none cursor-pointer"
          >
            {q.questionNumber || idx + 1}.
          </span>
          <div className="text-base sm:text-lg font-bold text-on-surface leading-relaxed prose dark:prose-invert max-w-none flex-1">
            <MarkdownRenderer content={q.title} currentTheme={currentTheme} />
          </div>
        </div>

        {q.codeSnippet && (
          <div className="bg-surface-container-low rounded-xl border border-outline-variant overflow-hidden mb-6 sm:mb-8 ml-0 sm:ml-10 shadow-inner p-4 prose dark:prose-invert max-w-none">
            <MarkdownRenderer content={q.codeSnippet} currentTheme={currentTheme} />
          </div>
        )}

        {q.imageUrl && (
          <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-outline-variant bg-surface-container-low mb-6 sm:mb-8 shadow-xs group">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={q.imageUrl}
              alt={`${q.subject || "문항"} #${q.questionNumber || idx + 1} 첨부 이미지`}
              onClick={() => onZoomImage(q.imageUrl || "")}
              className="w-full h-full object-cover cursor-zoom-in transition-transform duration-300 group-hover:scale-[1.01]"
            />
            <button
              type="button"
              onClick={() => onZoomImage(q.imageUrl || "")}
              className="absolute bottom-2.5 right-2.5 flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-black/65 hover:bg-black/80 text-white text-[11px] font-semibold backdrop-blur-xs opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer shadow-xs"
              title="이미지 크게 보기"
            >
              <Maximize2 size={12} />
              <span>원본 보기</span>
            </button>
          </div>
        )}

        <div className="ml-0 sm:ml-10">
          {isMultipleChoice ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3">
              {currentOptions?.map((option, oIdx) => {
                const optionNum = String(oIdx + 1);
                const isSelected = userAnswer === optionNum;
                const isOptCorrect = Array.isArray(activeCorrectAnswer)
                  ? activeCorrectAnswer.includes(optionNum)
                  : activeCorrectAnswer === optionNum;

                let buttonClass =
                  "bg-surface-container-low border-outline-variant hover:bg-surface-container text-on-surface";
                if (isSelected) {
                  buttonClass =
                    "bg-primary/10 border-primary text-primary shadow-xs ring-1 ring-primary";
                }

                if (isSubmitted) {
                  if (isOptCorrect) {
                    buttonClass =
                      "bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500 z-10";
                  } else if (isSelected && !isOptCorrect) {
                    buttonClass =
                      "bg-red-500/15 border-red-500 text-red-600 dark:text-red-400 ring-1 ring-red-500";
                  } else {
                    buttonClass =
                      "bg-surface-container-low border-outline-variant text-on-surface-variant opacity-50 cursor-not-allowed";
                  }
                }

                const badgeClass =
                  isSubmitted && isOptCorrect
                    ? "bg-emerald-500 text-white"
                    : isSubmitted && isSelected
                      ? "bg-red-500 text-white"
                      : isSelected
                        ? "bg-primary text-on-primary"
                        : "bg-surface-container text-on-surface-variant border border-outline-variant";

                return (
                  <button
                    key={oIdx}
                    type="button"
                    onClick={() => !isSubmitted && onOptionSelect(q._id, optionNum)}
                    onDoubleClick={(e) => {
                      e.preventDefault();
                      if (!isSubmitted) {
                        onOptionDoubleClick(q._id, q, optionNum);
                      }
                    }}
                    disabled={isSubmitted}
                    title={
                      !isSubmitted ? "클릭: 보기 선택 | 더블클릭: 즉시 정답 확인" : undefined
                    }
                    className={`w-full text-left p-3.5 sm:p-4 rounded-xl border transition-[color,background-color,border-color,opacity,transform] flex items-center gap-3 sm:gap-4 ${buttonClass} cursor-pointer select-none`}
                  >
                    <span
                      className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs sm:text-sm font-bold shrink-0 shadow-xs ${badgeClass}`}
                    >
                      {optionNum}
                    </span>
                    <span className="text-sm font-medium leading-snug break-keep min-w-0 flex-1">
                      {option}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="mt-2 sm:mt-4">
              <input
                type="text"
                value={userAnswer}
                onChange={(e) => onTextChange(q._id, e)}
                disabled={isSubmitted}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !isSubmitted && userAnswer.trim()) {
                    onSubmit(q._id, q);
                  }
                }}
                placeholder="주관식 정답을 입력하세요 (Enter: 정답 확인)"
                className={`w-full max-w-md bg-surface-container-low border rounded-xl px-4 py-3 sm:py-3.5 text-sm sm:text-base text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus:border-primary disabled:opacity-80 transition-colors ${
                  isSubmitted
                    ? isCorrect
                      ? "border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold"
                      : "border-red-500 bg-red-500/10 text-red-600 dark:text-red-400 font-semibold"
                    : "border-outline-variant"
                }`}
              />
            </div>
          )}
        </div>
      </div>

      {/* 정답 제출 및 해설 영역 */}
      <div className="bg-surface-container-low p-4 sm:p-5 border-t border-outline-variant">
        {!isSubmitted ? (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => onSubmit(q._id, q)}
              disabled={!userAnswer || userAnswer.trim() === ""}
              className="w-full sm:w-auto bg-primary hover:opacity-90 disabled:opacity-30 text-on-primary font-bold py-3 sm:py-2.5 px-6 sm:px-8 rounded-xl transition-[color,background-color,border-color,opacity,transform] shadow-xs text-sm cursor-pointer"
            >
              정답 확인
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div
              className={`p-3.5 sm:p-4 rounded-xl flex items-center gap-2 sm:gap-3 font-bold text-sm sm:text-base shadow-xs ${
                isCorrect
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                  : "bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20"
              }`}
            >
              {isCorrect ? (
                <CheckCircle size={20} className="shrink-0 text-emerald-500" />
              ) : (
                <XCircle size={20} className="shrink-0 text-red-500" />
              )}
              <span>{isCorrect ? "정답입니다!" : "오답입니다."}</span>
            </div>

            {isExplanationShown && (
              <div className="p-4 sm:p-5 bg-surface-container-lowest rounded-xl border border-outline-variant shadow-xs space-y-3">
                <div className="text-sm sm:text-base font-bold text-primary mb-2 sm:mb-3">
                  정답:{" "}
                  {Array.isArray(activeCorrectAnswer)
                    ? activeCorrectAnswer.join(", ")
                    : activeCorrectAnswer}
                </div>
                {q.explanation ? (
                  <div className="text-on-surface text-xs sm:text-sm leading-relaxed bg-surface-container-low p-3 sm:p-4 rounded-xl border border-outline-variant prose dark:prose-invert max-w-none">
                    <span className="font-bold text-on-surface-variant block mb-1 sm:mb-2">
                      해설
                    </span>
                    <MarkdownRenderer content={q.explanation} currentTheme={currentTheme} />
                  </div>
                ) : (
                  <div className="text-on-surface-variant text-xs sm:text-sm italic">
                    등록된 해설이 없습니다.
                  </div>
                )}

                <div className="flex justify-end pt-2 border-t border-outline-variant">
                  <button
                    type="button"
                    onClick={() => onOpenReport(q)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-destructive/10 hover:bg-destructive/20 text-destructive text-xs font-bold rounded-lg transition-colors cursor-pointer"
                  >
                    <AlertCircle size={14} /> 문제 오류 신고하기
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
