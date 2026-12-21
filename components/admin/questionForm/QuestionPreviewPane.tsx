"use client";

import React from "react";
import { Check, EyeOff, Loader2, Save } from "lucide-react";
import { MarkdownRenderer } from "@/components/common/MarkdownRenderer";
import type { QuestionFormState } from "./types";

interface QuestionPreviewPaneProps {
  formData: QuestionFormState;
  editMode: boolean;
  isSaving: boolean;
  showResolveButton: boolean;
  onBackToEdit: () => void;
  onSave: (resolveAlso: boolean) => void;
}

export function QuestionPreviewPane({
  formData,
  editMode,
  isSaving,
  showResolveButton,
  onBackToEdit,
  onSave,
}: QuestionPreviewPaneProps) {
  return (
    <div className="space-y-4">
      <div className="bg-surface-container-low border border-dashed border-amber-500/40 p-5 rounded-xl space-y-4">
        <div className="text-xs text-amber-600 dark:text-amber-400 font-semibold">
          시험 응시 화면 실시간 미리보기 (구문 강조 적용)
        </div>

        <div className="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-on-surface-variant font-mono">
            <span>[{formData.subject || "과목 미입력"}]</span>
            <span>·</span>
            <span>{formData.examType || "회차 미입력"}</span>
            <span>·</span>
            <span>{formData.questionNumber || "0"}번 문제</span>
          </div>

          <div className="text-sm sm:text-base font-semibold text-on-surface leading-relaxed max-w-none">
            <MarkdownRenderer content={formData.title || "작성된 문제 지문이 없습니다."} />
          </div>

          {formData.codeSnippet && (
            <div className="bg-surface-container-low text-on-surface p-4 rounded-lg text-xs overflow-x-auto border border-outline-variant leading-relaxed max-w-none font-mono">
              <MarkdownRenderer content={formData.codeSnippet} />
            </div>
          )}

          {formData.imageUrl && (
            <div className="w-full aspect-video rounded-lg overflow-hidden border border-outline-variant bg-surface-container-low">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={formData.imageUrl}
                alt="문항 첨부 이미지 미리보기"
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {formData.questionType === "multiple-choice" && (
            <div className="space-y-2 pt-2">
              {formData.options.map((opt, idx) => {
                const isCorrect = formData.correctAnswer.includes(String(idx + 1));
                return (
                  <div
                    key={idx}
                    className={`p-3 rounded-lg border text-xs font-medium flex items-center gap-3 ${
                      isCorrect
                        ? "border-primary/50 bg-primary/5 text-on-surface"
                        : "border-outline-variant bg-surface-container-low text-on-surface"
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center font-semibold text-xs shrink-0 ${
                        isCorrect
                          ? "bg-primary text-on-primary"
                          : "bg-surface-container text-on-surface"
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span className="truncate">{opt || `보기 ${idx + 1}`}</span>
                    {isCorrect && (
                      <span className="ml-auto text-[11px] font-semibold text-primary px-2 py-0.5 bg-primary/10 rounded">
                        정답
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {formData.explanation && (
            <div className="mt-4 p-4 bg-primary/10 rounded-lg border border-primary/30 text-xs text-on-surface space-y-1">
              <span className="font-semibold text-primary block">정답 및 해설</span>
              <div className="leading-relaxed max-w-none">
                <MarkdownRenderer content={formData.explanation} />
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-outline-variant">
        <button
          type="button"
          onClick={onBackToEdit}
          className="ui-button flex items-center gap-1.5 px-4 py-2 rounded-lg border border-outline-variant bg-surface-container hover:bg-surface-container-high text-on-surface text-xs cursor-pointer transition-colors"
        >
          <EyeOff size={13} />
          <span>← 다시 편집하기</span>
        </button>

        <div className="flex items-center gap-2">
          {showResolveButton && (
            <button
              type="button"
              onClick={() => onSave(true)}
              disabled={isSaving}
              className="ui-button flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs cursor-pointer disabled:opacity-50"
            >
              {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
              <span>수정 & 신고 해결완료 보관</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onSave(false)}
            disabled={isSaving}
            className="ui-button flex items-center gap-1.5 px-5 py-2 bg-primary hover:opacity-90 text-on-primary rounded-lg transition-opacity text-xs sm:text-sm cursor-pointer disabled:opacity-50"
          >
            {isSaving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
            <span>{editMode ? "수정 완료 (저장)" : "새 문항 저장"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
