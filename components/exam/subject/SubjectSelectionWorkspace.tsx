"use client";

import { useMounted } from "@/lib/hooks/useMounted";
import { useSubjectSelection } from "./useSubjectSelection";
import { SubjectSelectionHeader } from "./SubjectSelectionHeader";
import { SubjectSelectionPanel } from "./SubjectSelectionPanel";
import { ExamTypeSelectionPanel } from "./ExamTypeSelectionPanel";

export function SubjectSelectionWorkspace() {
  const mounted = useMounted();
  const {
    isLoading,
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

  if (!mounted) return null;

  return (
    <div className="w-full space-y-6 pb-12 text-on-surface">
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
    </div>
  );
}
