"use client";

import React, { useEffect, useRef, useState } from "react";
import { Lock, ScanText, X } from "lucide-react";
import { ScrollArea } from "@/components/ui/ScrollArea";
import { toast } from "@/lib/toast";
import type { AIParsedQuestion, AIQuestionImportModalProps } from "./aiImport/types";
import { SAMPLE_EXAM_TEXT, parseExamQuestions } from "./aiImport/parseQuestions";
import { AIImportMetadataFields } from "./aiImport/AIImportMetadataFields";
import { AIImportInputSection } from "./aiImport/AIImportInputSection";
import { AIParsedPreviewList } from "./aiImport/AIParsedPreviewList";

export type { AIParsedQuestion, AIQuestionImportModalProps };

export function AIQuestionImportModal({
  isOpen,
  onClose,
  defaultSubject = "소프트웨어공학",
  defaultExamType = "2024년 2회차",
  subjectsList = [],
  examTypesList = [],
}: AIQuestionImportModalProps) {
  const [subject, setSubject] = useState(defaultSubject);
  const [examType, setExamType] = useState(defaultExamType);
  const [rawText, setRawText] = useState("");
  const [parsedQuestions, setParsedQuestions] = useState<AIParsedQuestion[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const analyzeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (analyzeTimerRef.current !== null) {
        clearTimeout(analyzeTimerRef.current);
      }
    };
  }, []);

  if (!isOpen) return null;

  const handleLoadSample = () => {
    setRawText(SAMPLE_EXAM_TEXT);
    toast.success("시험지 원문 샘플 텍스트를 불러왔습니다.");
  };

  const handleReset = () => {
    setRawText("");
    setParsedQuestions([]);
  };

  const handleParseText = () => {
    if (!rawText.trim()) {
      toast.warning("문서 스캔 텍스트 또는 PDF 복사 내용을 입력해주세요.");
      return;
    }

    if (analyzeTimerRef.current !== null) {
      clearTimeout(analyzeTimerRef.current);
    }

    setIsAnalyzing(true);
    analyzeTimerRef.current = setTimeout(() => {
      analyzeTimerRef.current = null;
      try {
        const results = parseExamQuestions(
          rawText,
          subject,
          examType,
          defaultSubject,
          defaultExamType
        );

        setParsedQuestions(results);
        setIsAnalyzing(false);
        if (results.length > 0) {
          toast.success(`AI 분석 완료: 총 ${results.length}개 문항이 성공적으로 파싱되었습니다.`);
        } else {
          toast.warning("문항 번호(1., 2. 등)를 감지하지 못했습니다. 형식을 확인해주세요.");
        }
      } catch {
        setIsAnalyzing(false);
        toast.error("텍스트 분석 중 오류가 발생했습니다.");
      }
    }, 350);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3 sm:p-5 animate-fade-in select-none">
      <div
        className="bg-surface-container-lowest border border-outline-variant rounded-xl w-full max-w-4xl max-h-[92vh] shadow-lg flex flex-col justify-between overflow-hidden text-on-surface"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 1. 모달 상단 헤더 */}
        <div className="p-4 sm:p-5 border-b border-outline-variant flex items-center justify-between bg-surface-container-low/40 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0 shadow-2xs">
              <ScanText size={18} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-base text-on-surface truncate">
                  AI 기출문제 자동 등록
                </h3>
                <span className="ui-badge px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500 border border-amber-500/30 font-mono text-[10px] font-bold">
                  기능 준비 중 (Phase 2)
                </span>
              </div>
              <p className="ui-caption text-on-surface-variant font-light truncate mt-0.5">
                시험지 스캔 텍스트나 PDF 복사본을 붙여넣으면 양식에 맞춰 문항을 추출하고 미리보기로 검증합니다.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer shrink-0 ml-2"
          >
            <X size={18} />
          </button>
        </div>

        {/* 2. 모달 바디 스크롤 영역 */}
        <ScrollArea maxHeight="calc(92vh - 145px)" className="p-4 sm:p-6 space-y-5">
          {/* 기능 준비 중 안내 배너 */}
          <div className="p-3.5 rounded-xl bg-primary/10 border border-primary/20 flex items-start gap-2.5 text-xs text-on-surface">
            <ScanText size={16} className="text-primary shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-primary">현재 AI 문항 파싱 사전 검증 미리보기 단계입니다</p>
              <p className="text-on-surface-variant leading-relaxed">
                문서 스캔 텍스트나 PDF에서 복사한 내용을 붙여넣으면 AI가 <strong>문제, 보기 1~4번, 정답, 해설</strong>을 양식에 맞춰 자동 추출합니다. 하단의 문항별 카드(1번, 2번, 3번...)를 통해 등록 전 정합성을 확인할 수 있으며, DB 일괄 저장은 추후 AI 모델 연동 시 활성화됩니다.
              </p>
            </div>
          </div>

          <AIImportMetadataFields
            subject={subject}
            onSubjectChange={setSubject}
            examType={examType}
            onExamTypeChange={setExamType}
            subjectsList={subjectsList}
            examTypesList={examTypesList}
          />

          <AIImportInputSection
            rawText={rawText}
            onRawTextChange={setRawText}
            onLoadSample={handleLoadSample}
            onReset={handleReset}
            onParse={handleParseText}
            isAnalyzing={isAnalyzing}
          />

          <AIParsedPreviewList parsedQuestions={parsedQuestions} />
        </ScrollArea>

        {/* 3. 모달 하단 액션 바 */}
        <div className="p-4 sm:p-5 border-t border-outline-variant bg-surface-container-low/40 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-xs text-on-surface-variant">
            <Lock size={13} className="text-amber-500 shrink-0" />
            <span>
              {parsedQuestions.length > 0
                ? `총 ${parsedQuestions.length}개 문항 감지됨 (현재 DB 저장은 비활성화 상태)`
                : "스캔/PDF 텍스트를 입력하고 분석을 먼저 진행해주세요."}
            </span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-outline-variant bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold transition-colors cursor-pointer"
            >
              닫기
            </button>

            <button
              type="button"
              disabled={true}
              onClick={() => {
                toast.info("현재 AI 추출 엔진 연동 준비 중입니다. 문항 파싱 미리보기만 이용 가능합니다.");
              }}
              className="px-5 py-2 rounded-xl bg-primary/40 text-on-primary/70 text-xs font-bold transition-[color,background-color,border-color,opacity,transform] shadow-xs flex items-center gap-1.5 cursor-not-allowed opacity-60"
              title="AI 엔진 정식 연동 시 활성화됩니다"
            >
              <Lock size={13} />
              <span>
                {parsedQuestions.length > 0
                  ? `${parsedQuestions.length}개 문항 일괄 등록 (현재 비활성화)`
                  : "일괄 등록 (현재 비활성화)"}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
