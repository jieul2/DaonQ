"use client";

import { BookOpen, Calendar, CheckSquare, Layers, RotateCcw, Square } from "lucide-react";
import { ScrollArea } from "@/components/ui/ScrollArea";
import type { ExamTypeSummary } from "./types";

interface ExamTypeSelectionPanelProps {
  isLoading: boolean;
  totalSubjectsCount: number;
  selectedSubjects: string[];
  isAllSubjectsSelected: boolean;
  examTypeSummaries: ExamTypeSummary[];
  effectiveSelectedExamTypes: string[];
  isAllExamTypesSelected: boolean;
  onSelectAllSubjects: () => void;
  onToggleExamType: (examType: string) => void;
  onToggleAllExamTypes: () => void;
  onResetExamTypes: () => void;
}

export function ExamTypeSelectionPanel({
  isLoading,
  totalSubjectsCount,
  selectedSubjects,
  isAllSubjectsSelected,
  examTypeSummaries,
  effectiveSelectedExamTypes,
  isAllExamTypesSelected,
  onSelectAllSubjects,
  onToggleExamType,
  onToggleAllExamTypes,
  onResetExamTypes,
}: ExamTypeSelectionPanelProps) {
  const availableCount = examTypeSummaries.length;

  return (
    <div className="lg:col-span-7 flex flex-col space-y-4">
      <div className="bg-surface-container-lowest border border-outline-variant p-5 rounded-xl shadow-xs space-y-4 text-on-surface">
        {/* 섹션 헤더 */}
        <div className="flex items-center justify-between pb-3 border-b border-outline-variant/60">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center font-mono">
              2
            </span>
            <h2 className="ui-section-title">기출 회차 선택</h2>
          </div>
          <span className="ui-badge px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-mono">
            {effectiveSelectedExamTypes.length} / {availableCount}개 선택
          </span>
        </div>

        {/* 과목 미선택 시 가이드 안내 영역 */}
        {selectedSubjects.length === 0 ? (
          <div className="py-20 px-6 flex flex-col items-center justify-center text-center gap-3 bg-surface-container-low/30 rounded-xl border border-dashed border-outline-variant">
            <div className="w-12 h-12 rounded-lg bg-primary/10 text-primary flex items-center justify-center shadow-xs">
              <BookOpen size={24} />
            </div>
            <div className="space-y-1">
              <p className="font-bold text-sm text-on-surface">
                좌측에서 응시할 과목을 먼저 선택해주세요
              </p>
              <p className="text-xs text-on-surface-variant max-w-md">
                과목을 1개 이상 선택하면 해당 과목의 회차가 표시됩니다.
              </p>
            </div>
            <button
              type="button"
              onClick={onSelectAllSubjects}
              disabled={isLoading || totalSubjectsCount === 0}
              className="mt-2 px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-primary text-xs font-bold transition-colors cursor-pointer border border-primary/25 disabled:opacity-50"
            >
              모든 과목 전체 선택하기
            </button>
          </div>
        ) : availableCount === 0 ? (
          <div className="py-20 px-6 flex flex-col items-center justify-center text-center gap-2 bg-surface-container-low/30 rounded-xl border border-dashed border-outline-variant">
            <p className="font-bold text-sm text-on-surface">등록된 기출 회차가 없습니다</p>
            <p className="text-xs text-on-surface-variant">
              선택하신 과목에 등록된 회차 데이터가 없습니다.
            </p>
          </div>
        ) : (
          <>
            {/* 선택된 활성 과목 필터 뱃지 바 */}
            <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-on-surface-variant font-medium shrink-0 flex items-center gap-1">
                <BookOpen size={13} className="text-primary" />
                선택 과목:
              </span>
              {isAllSubjectsSelected ? (
                <span className="px-2 py-0.5 rounded-md bg-primary/15 text-primary font-bold">
                  전체 과목 통합 ({totalSubjectsCount}개)
                </span>
              ) : (
                selectedSubjects.map((s) => (
                  <span
                    key={s}
                    className="px-2 py-0.5 rounded-md bg-surface-container text-on-surface font-semibold text-xs border border-outline-variant/60"
                  >
                    {s}
                  </span>
                ))
              )}
            </div>

            {/* 전체 회차 선택 토글 및 초기화 바 */}
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onToggleAllExamTypes}
                disabled={availableCount === 0}
                className={`flex-1 p-3 rounded-xl border text-left font-bold flex justify-between items-center transition-[color,background-color,border-color,opacity,transform] ${
                  availableCount === 0 ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
                } ${
                  isAllExamTypesSelected
                    ? "bg-primary/10 border-primary text-primary shadow-xs"
                    : "bg-surface-container-low border-outline-variant text-on-surface hover:bg-surface-container"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Layers size={17} className="text-primary shrink-0" />
                  <span className="text-xs sm:text-sm truncate">
                    전체 회차 선택 ({availableCount}개)
                  </span>
                </div>
                {isAllExamTypesSelected ? (
                  <CheckSquare size={17} className="text-primary shrink-0 ml-1.5" />
                ) : (
                  <Square size={17} className="text-on-surface-variant shrink-0 ml-1.5" />
                )}
              </button>

              {effectiveSelectedExamTypes.length > 0 && (
                <button
                  type="button"
                  onClick={onResetExamTypes}
                  className="px-3 py-3 rounded-xl border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface-variant hover:text-destructive text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                  title="선택된 회차 모두 해제"
                >
                  <RotateCcw size={14} />
                  <span className="hidden sm:inline">초기화</span>
                </button>
              )}
            </div>

            {/* 회차 2열 카드 그리드 리스트 */}
            <ScrollArea maxHeight="470px" className="pr-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {examTypeSummaries.map(({ examType, questionCount, coveredSubjects }) => {
                  const isChecked = effectiveSelectedExamTypes.includes(examType);

                  return (
                    <button
                      key={examType}
                      type="button"
                      onClick={() => onToggleExamType(examType)}
                      className={`p-3.5 rounded-xl border text-left flex flex-col justify-between gap-2.5 transition-[color,background-color,border-color,opacity,transform] cursor-pointer ${
                        isChecked
                          ? "bg-primary/10 border-primary text-primary shadow-xs ring-1 ring-primary/30"
                          : "bg-surface-container-low border-outline-variant text-on-surface hover:bg-surface-container"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 w-full">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <Calendar size={14} className="text-primary shrink-0" />
                            <span className="font-bold text-sm text-on-surface truncate">
                              {examType}
                            </span>
                          </div>
                          <span className="text-xs font-mono font-semibold text-primary block mt-0.5">
                            {questionCount}문제 출제
                          </span>
                        </div>

                        {isChecked ? (
                          <CheckSquare size={18} className="text-primary shrink-0 mt-0.5" />
                        ) : (
                          <Square size={18} className="text-on-surface-variant shrink-0 mt-0.5" />
                        )}
                      </div>

                      {/* 포함된 과목 태그 */}
                      <div className="flex flex-wrap gap-1">
                        {coveredSubjects.map((subName) => (
                          <span
                            key={subName}
                            className="text-[11px] px-1.5 py-0.5 rounded-sm bg-surface-container text-on-surface-variant font-medium truncate max-w-[140px]"
                          >
                            {subName}
                          </span>
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </ScrollArea>
          </>
        )}
      </div>
    </div>
  );
}
