"use client";

import { CheckSquare, Layers, Loader2, RotateCcw, Square } from "lucide-react";
import { ScrollArea } from "@/components/ui/ScrollArea";
import type { SubjectSummary } from "./types";

interface SubjectSelectionPanelProps {
  isLoading: boolean;
  subjectSummaries: SubjectSummary[];
  selectedSubjects: string[];
  isAllSubjectsSelected: boolean;
  onToggleSubject: (subject: string) => void;
  onToggleAllSubjects: () => void;
  onResetSubjects: () => void;
}

export function SubjectSelectionPanel({
  isLoading,
  subjectSummaries,
  selectedSubjects,
  isAllSubjectsSelected,
  onToggleSubject,
  onToggleAllSubjects,
  onResetSubjects,
}: SubjectSelectionPanelProps) {
  const totalCount = subjectSummaries.length;

  return (
    <div className="lg:col-span-5 flex flex-col space-y-4">
      <div className="bg-surface-container-lowest border border-outline-variant p-5 rounded-xl shadow-xs space-y-4 text-on-surface">
        {/* 섹션 헤더 */}
        <div className="flex items-center justify-between pb-3 border-b border-outline-variant/60">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center font-mono">
              1
            </span>
            <h2 className="ui-section-title">과목 선택</h2>
          </div>
          <span className="ui-badge px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-mono">
            {selectedSubjects.length} / {totalCount}개 선택
          </span>
        </div>

        {/* 전체 과목 선택 토글 및 초기화 */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onToggleAllSubjects}
            disabled={isLoading || totalCount === 0}
            className={`flex-1 p-3 rounded-xl border text-left font-bold flex justify-between items-center transition-[color,background-color,border-color,opacity,transform] ${
              isLoading || totalCount === 0 ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
            } ${
              isAllSubjectsSelected
                ? "bg-primary/10 border-primary text-primary shadow-xs"
                : "bg-surface-container-low border-outline-variant text-on-surface hover:bg-surface-container"
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Layers size={17} className="text-primary shrink-0" />
              <span className="text-xs sm:text-sm truncate">
                전체 과목 선택 ({totalCount}개)
              </span>
            </div>
            {isAllSubjectsSelected ? (
              <CheckSquare size={17} className="text-primary shrink-0 ml-1.5" />
            ) : (
              <Square size={17} className="text-on-surface-variant shrink-0 ml-1.5" />
            )}
          </button>

          {selectedSubjects.length > 0 && (
            <button
              type="button"
              onClick={onResetSubjects}
              className="px-3 py-3 rounded-xl border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface-variant hover:text-destructive text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              title="선택된 과목 모두 해제"
            >
              <RotateCcw size={14} />
              <span className="hidden sm:inline">초기화</span>
            </button>
          )}
        </div>

        {/* 과목 목록 리스트 */}
        {isLoading ? (
          <div className="text-center py-14 text-on-surface-variant text-xs flex flex-col items-center justify-center gap-2">
            <Loader2 size={20} className="animate-spin text-primary" />
            <span>과목 목록을 불러오는 중입니다...</span>
          </div>
        ) : totalCount === 0 ? (
          <div className="text-center py-14 text-on-surface-variant text-xs bg-surface-container-low/30 rounded-xl border border-dashed border-outline-variant">
            현재 활성화된 문제가 있는 과목이 없습니다.
          </div>
        ) : (
          <ScrollArea maxHeight="540px" className="pr-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
              {subjectSummaries.map(({ subject, questionCount, examCount }) => {
                const isChecked = selectedSubjects.includes(subject);

                return (
                  <button
                    key={subject}
                    type="button"
                    onClick={() => onToggleSubject(subject)}
                    className={`p-3.5 rounded-xl border text-left flex justify-between items-center transition-[color,background-color,border-color,opacity,transform] cursor-pointer ${
                      isChecked
                        ? "bg-primary/10 border-primary text-primary shadow-xs ring-1 ring-primary/30"
                        : "bg-surface-container-low border-outline-variant text-on-surface hover:bg-surface-container"
                    }`}
                  >
                    <div className="min-w-0 flex-1 pr-2">
                      <span className="font-bold text-sm text-on-surface block truncate">
                        {subject}
                      </span>
                      <div className="flex items-center gap-1.5 text-xs text-on-surface-variant font-mono mt-0.5">
                        <span className="text-primary font-semibold">{questionCount}문제</span>
                        <span>·</span>
                        <span>{examCount}개 회차</span>
                      </div>
                    </div>
                    {isChecked ? (
                      <CheckSquare size={18} className="text-primary shrink-0" />
                    ) : (
                      <Square size={18} className="text-on-surface-variant shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </ScrollArea>
        )}
      </div>
    </div>
  );
}
