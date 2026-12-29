"use client";

import React from "react";
import { HelpCircle } from "lucide-react";
import type { QuestionFormState } from "./types";

interface QuestionBasicFieldsProps {
  formData: QuestionFormState;
  onChange: (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => void;
  onTypeChange: (type: "multiple-choice" | "short-answer") => void;
}

export function QuestionBasicFields({
  formData,
  onChange,
  onTypeChange,
}: QuestionBasicFieldsProps) {
  return (
    <>
      <div className="flex gap-2 p-1 bg-surface-container-low rounded-lg border border-outline-variant">
        <button
          type="button"
          onClick={() => onTypeChange("multiple-choice")}
          className={`flex-1 py-2 rounded-md text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
            formData.questionType === "multiple-choice"
              ? "bg-primary text-on-primary"
              : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
          }`}
        >
          객관식
        </button>
        <button
          type="button"
          onClick={() => onTypeChange("short-answer")}
          className={`flex-1 py-2 rounded-md text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
            formData.questionType === "short-answer"
              ? "bg-primary text-on-primary"
              : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
          }`}
        >
          주관식 (단답형)
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs sm:text-sm font-semibold mb-1.5 text-on-surface">
            과목명
          </label>
          <input
            required
            type="text"
            name="subject"
            value={formData.subject}
            onChange={onChange}
            placeholder="예: 컴퓨터구조, 소프트웨어공학"
            className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-2.5 text-xs sm:text-sm focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 text-on-surface placeholder:text-on-surface-variant/50"
          />
        </div>
        <div>
          <label className="block text-xs sm:text-sm font-semibold mb-1.5 text-on-surface">
            기출 회차
          </label>
          <input
            required
            type="text"
            name="examType"
            value={formData.examType}
            onChange={onChange}
            placeholder="예: [기출문제] 2026년 1회"
            className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-2.5 text-xs sm:text-sm focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 text-on-surface placeholder:text-on-surface-variant/50"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs sm:text-sm font-semibold mb-1.5 text-on-surface">
          문제 번호
        </label>
        <input
          required
          type="number"
          name="questionNumber"
          value={formData.questionNumber}
          onChange={onChange}
          placeholder="1"
          className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-2.5 text-xs sm:text-sm focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 text-on-surface"
        />
      </div>

      <div>
        <label className="block text-xs sm:text-sm font-semibold mb-1.5 text-on-surface flex items-center gap-1.5">
          <HelpCircle size={15} className="text-primary" /> 문제 지문 (내용)
        </label>
        <textarea
          required
          name="title"
          value={formData.title}
          onChange={onChange}
          rows={3}
          placeholder="문제 지문을 입력하세요 (마크다운 지원)..."
          className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-3 text-xs sm:text-sm focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 text-on-surface placeholder:text-on-surface-variant/50 leading-relaxed"
        />
      </div>
    </>
  );
}
