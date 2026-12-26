"use client";

import Link from "next/link";
import { ArrowRight, GraduationCap, RotateCcw } from "lucide-react";

interface SubjectSelectionHeaderProps {
  isLoading: boolean;
  totalSubjectsCount: number;
  selectedSubjectsCount: number;
  totalExamTypesCount: number;
  selectedExamTypesCount: number;
  finalQuestionCount: number;
  onResetAll: () => void;
  onStartExam: () => void;
}

export function SubjectSelectionHeader({
  isLoading,
  totalSubjectsCount,
  selectedSubjectsCount,
  totalExamTypesCount,
  selectedExamTypesCount,
  finalQuestionCount,
  onResetAll,
  onStartExam,
}: SubjectSelectionHeaderProps) {
  const hasSelection = selectedSubjectsCount > 0 || selectedExamTypesCount > 0;
  const isStartDisabled =
    isLoading ||
    selectedSubjectsCount === 0 ||
    selectedExamTypesCount === 0 ||
    finalQuestionCount === 0;

  const subtitle =
    selectedSubjectsCount === 0
      ? "응시할 과목을 선택하면 해당 과목의 출제 기출 회차가 우측에 나타납니다."
      : selectedExamTypesCount === 0
        ? "우측에서 원하는 기출 회차를 1개 이상 선택한 후 상단의 시작 버튼을 누르세요."
        : `선택된 ${selectedSubjectsCount}개 과목 · ${selectedExamTypesCount}개 회차의 기출문제(${finalQuestionCount}문항)를 풀이합니다.`;

  const startTitle =
    selectedSubjectsCount === 0
      ? "과목을 1개 이상 선택해주세요"
      : selectedExamTypesCount === 0
        ? "회차를 1개 이상 선택해주세요"
        : "선택한 과목 및 회차 기출문제 풀이 시작";

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5 pb-4 border-b border-outline-variant">
      <div className="min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <h1 className="ui-page-title break-keep">기출문제 학습 설정</h1>
          <span className="ui-badge px-2.5 py-0.5 rounded-full bg-surface-container text-primary font-mono font-bold shrink-0">
            과목 {selectedSubjectsCount}/{totalSubjectsCount}개 · 회차 {selectedExamTypesCount}/
            {totalExamTypesCount}개
          </span>
          {finalQuestionCount > 0 && (
            <span className="ui-badge px-2.5 py-0.5 rounded-full bg-primary/15 text-primary font-mono font-bold animate-in fade-in-50 shrink-0">
              총 {finalQuestionCount}문제 준비
            </span>
          )}
        </div>
        <p className="ui-page-subtitle mt-0.5 break-keep">{subtitle}</p>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar scrollbar-none flex-wrap sm:flex-nowrap py-1 max-w-full shrink-0">
        {hasSelection && (
          <button
            type="button"
            onClick={onResetAll}
            className="px-3 py-2 rounded-xl border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface-variant hover:text-destructive text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            title="과목 및 회차 선택 모두 초기화"
          >
            <RotateCcw size={14} className="shrink-0" />
            <span>전체 초기화</span>
          </button>
        )}

        <Link
          href="/exam/my"
          className="px-3 py-2 rounded-xl border border-primary/40 bg-primary/10 hover:bg-primary/15 text-primary text-xs font-semibold transition-colors shrink-0 whitespace-nowrap"
        >
          내 문제 · 공유
        </Link>

        <Link
          href="/"
          className="px-3 py-2 rounded-xl border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface text-xs font-semibold transition-colors shrink-0 whitespace-nowrap"
        >
          ← 메인으로
        </Link>

        <button
          type="button"
          onClick={onStartExam}
          disabled={isStartDisabled}
          className="flex-1 sm:flex-initial justify-center px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-primary hover:opacity-90 disabled:opacity-40 text-on-primary font-bold text-xs sm:text-sm shadow-xs transition-all flex items-center gap-2 disabled:cursor-not-allowed cursor-pointer shrink-0 whitespace-nowrap"
          title={startTitle}
        >
          <GraduationCap size={16} className="shrink-0" />
          <span className="shrink-0 whitespace-nowrap">기출문제 풀이 시작하기</span>
          {finalQuestionCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-md bg-on-primary/20 text-on-primary text-[11px] font-mono font-bold shrink-0">
              {finalQuestionCount}문제
            </span>
          )}
          <ArrowRight size={15} className="shrink-0" />
        </button>
      </div>
    </div>
  );
}
