"use client";

import React from "react";
import { Minus, Plus } from "lucide-react";

interface QuestionOptionsEditorProps {
  options: string[];
  correctAnswer: string[];
  onSelectCorrect: (optNum: number) => void;
  onChangeOption: (index: number, value: string) => void;
  onAddOption: () => void;
  onRemoveOption: (index: number) => void;
}

export function QuestionOptionsEditor({
  options,
  correctAnswer,
  onSelectCorrect,
  onChangeOption,
  onAddOption,
  onRemoveOption,
}: QuestionOptionsEditorProps) {
  return (
    <div className="space-y-3 p-4 bg-surface-container-low rounded-xl border border-outline-variant">
      <div className="flex justify-between items-center mb-1">
        <div>
          <h3 className="text-xs sm:text-sm font-semibold text-on-surface">
            객관식 보기 입력 (최소 2개 이상)
          </h3>
          <p className="text-[11px] text-on-surface-variant">
            보기 번호를 클릭하면 해당 번호가 정답으로 지정됩니다.
          </p>
        </div>
        <button
          type="button"
          onClick={onAddOption}
          className="ui-button flex items-center gap-1 text-xs bg-primary hover:opacity-90 text-on-primary px-3 py-1.5 rounded-lg cursor-pointer"
        >
          <Plus size={14} /> 보기 추가
        </button>
      </div>

      {options.map((option, index) => {
        const isCorrect = correctAnswer.includes(String(index + 1));
        return (
          <div key={index} className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onSelectCorrect(index + 1)}
              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 transition-colors cursor-pointer ${
                isCorrect
                  ? "bg-primary text-on-primary"
                  : "bg-surface-container text-on-surface hover:bg-surface-container-high border border-outline-variant"
              }`}
              title={`클릭하여 ${index + 1}번을 정답으로 지정`}
            >
              {index + 1}
            </button>
            <input
              required
              type="text"
              value={option}
              onChange={(e) => onChangeOption(index, e.target.value)}
              placeholder={`${index + 1}번 보기 입력...`}
              className={`flex-1 bg-surface-container-lowest border rounded-lg p-2.5 text-xs sm:text-sm focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 text-on-surface ${
                isCorrect ? "border-primary/50" : "border-outline-variant"
              }`}
            />
            {isCorrect && (
              <span className="text-[11px] font-semibold text-primary shrink-0 px-2 py-0.5 bg-primary/10 border border-primary/20 rounded">
                정답
              </span>
            )}
            {options.length > 2 && (
              <button
                type="button"
                onClick={() => onRemoveOption(index)}
                className="p-2 text-destructive hover:bg-destructive/10 rounded-lg cursor-pointer"
                title="보기 삭제"
              >
                <Minus size={16} />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
