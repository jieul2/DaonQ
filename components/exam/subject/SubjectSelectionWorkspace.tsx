"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useMounted } from "@/lib/hooks/useMounted";
import { useSubjectSelection } from "./useSubjectSelection";
import { SubjectSelectionHeader } from "./SubjectSelectionHeader";
import { SubjectSelectionPanel } from "./SubjectSelectionPanel";
import { ExamTypeSelectionPanel } from "./ExamTypeSelectionPanel";
import { ExamAccessRequestPanel } from "./ExamAccessRequestPanel";

export function SubjectSelectionWorkspace() {
  const mounted = useMounted();
  const [showRequestModal, setShowRequestModal] = useState(false);
  const {
    isLoading,
    isAdmin,
    myGrant,
    accessRequests,
    reloadAccess,
    subjects,
    subjectSummaries,
    selectedSubjects,
    availableExamTypes,
    examTypeSummaries,
    effectiveSelectedExamTypes,
    finalQuestionCount,
    isAllSubjectsSelected,
    isAllExamTypesSelected,
    handleToggleSubject,
    handleToggleAllSubjects,
    handleSelectAllSubjects,
    handleToggleExamType,
    handleToggleAllExamTypes,
    handleResetAll,
    handleResetExamTypes,
    handleStartExam,
  } = useSubjectSelection();

  useEffect(() => {
    if (!showRequestModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowRequestModal(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showRequestModal]);

  if (!mounted) return null;

  const hasAccess = isAdmin || subjects.length > 0;
  const shouldShowAccessOnly = !isLoading && !isAdmin && subjects.length === 0;

  return (
    <div className="w-full space-y-6 pb-12 text-on-surface">
      {shouldShowAccessOnly ? (
        <>
          <div className="border-b border-outline-variant pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h1 className="ui-page-title text-on-surface break-keep">기출문제 학습</h1>
              <p className="ui-page-subtitle text-on-surface-variant break-keep">
                허용된 공식 기출문제를 풀거나, 내 문제·공유받은 문제 세트를 바로 학습할 수 있습니다.
              </p>
            </div>
            <Link
              href="/exam/my"
              className="ui-button px-3.5 py-2 rounded-lg bg-primary text-on-primary text-xs hover:opacity-90 shrink-0 self-start sm:self-auto"
            >
              내 문제 만들기 · 공유
            </Link>
          </div>

          <ExamAccessRequestPanel
            requests={accessRequests}
            currentGrant={myGrant}
            hasExistingAccess={false}
            onSubmitted={reloadAccess}
          />
        </>
      ) : (
        <>
          <SubjectSelectionHeader
            isLoading={isLoading}
            totalSubjectsCount={subjects.length}
            selectedSubjectsCount={selectedSubjects.length}
            totalExamTypesCount={availableExamTypes.length}
            selectedExamTypesCount={effectiveSelectedExamTypes.length}
            finalQuestionCount={finalQuestionCount}
            onResetAll={handleResetAll}
            onStartExam={handleStartExam}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full items-start">
            <SubjectSelectionPanel
              isLoading={isLoading}
              subjectSummaries={subjectSummaries}
              selectedSubjects={selectedSubjects}
              isAllSubjectsSelected={isAllSubjectsSelected}
              onToggleSubject={handleToggleSubject}
              onToggleAllSubjects={handleToggleAllSubjects}
              onResetSubjects={handleResetAll}
            />

            <ExamTypeSelectionPanel
              isLoading={isLoading}
              totalSubjectsCount={subjects.length}
              selectedSubjects={selectedSubjects}
              isAllSubjectsSelected={isAllSubjectsSelected}
              examTypeSummaries={examTypeSummaries}
              effectiveSelectedExamTypes={effectiveSelectedExamTypes}
              isAllExamTypesSelected={isAllExamTypesSelected}
              onSelectAllSubjects={handleSelectAllSubjects}
              onToggleExamType={handleToggleExamType}
              onToggleAllExamTypes={handleToggleAllExamTypes}
              onResetExamTypes={handleResetExamTypes}
            />
          </div>

          {hasAccess && !isAdmin && (
            <div className="flex items-center justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowRequestModal(true)}
                className="ui-caption px-3 py-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface-variant hover:text-on-surface cursor-pointer transition-colors"
              >
                다른 과목·회차 접근 권한 요청
              </button>
            </div>
          )}

          {showRequestModal && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
              onClick={() => setShowRequestModal(false)}
            >
              <div
                className="w-full max-w-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <ExamAccessRequestPanel
                  requests={accessRequests}
                  currentGrant={myGrant}
                  hasExistingAccess={true}
                  isModal={true}
                  onClose={() => setShowRequestModal(false)}
                  onSubmitted={reloadAccess}
                />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
