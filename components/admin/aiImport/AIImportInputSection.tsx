"use client";

import React from "react";
import { Copy, FileText, Loader2, RotateCcw, ScanText } from "lucide-react";

const INPUT_PLACEHOLDER = `스캔한 시험지 텍스트나 PDF에서 복사한 원문을 이곳에 붙여넣으세요.
예시:
1. 소프트웨어 생명주기 모델 중 나선형 모델의 특징이 아닌 것은?
① 위험 분석 단계가 존재한다.
② 프로토타입 모델의 장점을 결합했다.
③ 대규모 시스템 개발에 적합하다.
④ 단계별 검증 없이 일괄 배포한다.
[정답] 4
[해설] 나선형 모델은 위험 분석을 반복하며 점진적으로 개발하는 모델입니다.`;

interface AIImportInputSectionProps {
  rawText: string;
  onRawTextChange: (value: string) => void;
  onLoadSample: () => void;
  onReset: () => void;
  onParse: () => void;
  isAnalyzing: boolean;
}

export function AIImportInputSection({
  rawText,
  onRawTextChange,
  onLoadSample,
  onReset,
  onParse,
  isAnalyzing,
}: AIImportInputSectionProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold text-on-surface flex items-center gap-1.5">
          <FileText size={14} className="text-primary" />
          <span>스캔 문서 / PDF 원문 텍스트 붙여넣기</span>
        </label>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onLoadSample}
            className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-primary/10 text-primary hover:bg-primary/20 border border-primary/25 transition-colors cursor-pointer flex items-center gap-1"
          >
            <Copy size={11} />
            <span>샘플 텍스트 채우기</span>
          </button>
          {rawText && (
            <button
              type="button"
              onClick={onReset}
              className="px-2 py-1 rounded-md text-[11px] font-semibold text-on-surface-variant hover:text-destructive hover:bg-surface-container transition-colors cursor-pointer flex items-center gap-1"
            >
              <RotateCcw size={11} />
              <span>초기화</span>
            </button>
          )}
        </div>
      </div>

      <textarea
        value={rawText}
        onChange={(e) => onRawTextChange(e.target.value)}
        placeholder={INPUT_PLACEHOLDER}
        rows={7}
        className="w-full p-3 bg-surface-container-low border border-outline-variant rounded-xl text-xs font-mono text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus:border-primary leading-relaxed resize-y"
      />

      <div className="flex justify-end pt-1">
        <button
          type="button"
          onClick={onParse}
          disabled={isAnalyzing || !rawText.trim()}
          className="px-4 py-2 rounded-xl bg-primary hover:opacity-90 disabled:opacity-40 text-on-primary text-xs font-bold transition-[color,background-color,border-color,opacity,transform] shadow-xs flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
        >
          {isAnalyzing ? (
            <>
              <Loader2 size={13} className="animate-spin" />
              <span>AI 문항 분석 및 구조화 중...</span>
            </>
          ) : (
            <>
              <ScanText size={13} />
              <span>AI 문항 분석 및 파싱하기</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
