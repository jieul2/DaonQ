"use client";

import { useMounted } from "@/lib/hooks/useMounted";
import { AIQuestionImportModal } from "@/components/admin/AIQuestionImportModal";
import { QuestionFormModal } from "@/components/admin/QuestionFormModal";
import { AdminQuestionsHeader } from "@/components/admin/questions/AdminQuestionsHeader";
import { QuestionsFilterBar } from "@/components/admin/questions/QuestionsFilterBar";
import { QuestionListContent } from "@/components/admin/questions/QuestionListContent";
import { QuestionsPagination } from "@/components/admin/questions/QuestionsPagination";
import { QuestionSettingsModal } from "@/components/admin/questions/modals/QuestionSettingsModal";
import { useAdminQuestions } from "@/components/admin/questions/useAdminQuestions";

export default function AdminQuestionsPage() {
  const mounted = useMounted();
  const state = useAdminQuestions();

  if (!mounted) return null;

  const subjects = ["All", ...state.subjectsList.map((s) => s.name)];

  return (
    <div className="space-y-4">
      <AdminQuestionsHeader
        onOpenSettings={() => state.setIsSettingsOpen(true)}
        onOpenAIModal={() => state.setIsAIModalOpen(true)}
        onOpenAddModal={state.openAddModal}
      />

      <div className="bg-surface-container-lowest p-3 sm:p-4 rounded-lg border border-outline-variant flex flex-col min-h-[640px] space-y-3">
        <QuestionsFilterBar
          totalCount={state.totalCount}
          viewMode={state.viewMode}
          onChangeViewMode={state.handleChangeViewMode}
          searchQuery={state.searchQuery}
          onSearchChange={state.setSearchQuery}
          sortBy={state.sortBy}
          onSortChange={(value) => {
            state.setSortBy(value);
            state.setCurrentPage(1);
          }}
          filterSubject={state.filterSubject}
          onSubjectChange={(value) => {
            state.setFilterSubject(value);
            state.setFilterExamType("All");
            state.setCurrentPage(1);
          }}
          filterExamType={state.filterExamType}
          onExamTypeChange={(value) => {
            state.setFilterExamType(value);
            state.setCurrentPage(1);
          }}
          subjects={subjects}
          examTypes={state.examTypesList}
        />

        <div className="flex-1 overflow-y-auto pr-1 relative">
          <QuestionListContent
            questions={state.savedQuestions}
            isLoading={state.isLoading}
            viewMode={state.viewMode}
            showQuestionId={state.showQuestionId}
            showCardActiveButtons={state.showCardActiveButtons}
            onEdit={state.openEditModal}
            onToggleActive={state.handleToggleCardActive}
            onResetHistory={state.handleResetHistory}
            onDelete={state.handleDelete}
          />
        </div>

        <QuestionsPagination
          totalCount={state.totalCount}
          currentPage={state.currentPage}
          totalPages={state.totalPages}
          pageSize={state.pageSize}
          isLoading={state.isLoading}
          onPageChange={state.setCurrentPage}
          onPageSizeChange={(size) => {
            state.setPageSize(size);
            state.setCurrentPage(1);
          }}
        />
      </div>

      <QuestionSettingsModal
        isOpen={state.isSettingsOpen}
        onClose={() => state.setIsSettingsOpen(false)}
        isTransferListExpanded={state.isTransferListExpanded}
        onToggleTransferList={() => state.setIsTransferListExpanded((prev) => !prev)}
        transferMode={state.transferMode}
        onChangeMode={state.handleTransferModeChange}
        subjectsList={state.subjectsList}
        examTypeStatsList={state.examTypeStatsList}
        selectedInactiveItems={state.selectedInactiveItems}
        setSelectedInactiveItems={state.setSelectedInactiveItems}
        selectedActiveItems={state.selectedActiveItems}
        setSelectedActiveItems={state.setSelectedActiveItems}
        inactiveSearch={state.inactiveSearch}
        onInactiveSearchChange={state.setInactiveSearch}
        activeSearch={state.activeSearch}
        onActiveSearchChange={state.setActiveSearch}
        isTogglingSubject={state.isTogglingSubject}
        onTransferItems={state.handleTransferItems}
        onTransferAll={state.handleTransferAll}
        onDeleteGroup={state.handleDeleteGroup}
        onDeleteSelected={state.handleDeleteSelected}
        showCardActiveButtons={state.showCardActiveButtons}
        onToggleShowCardButtons={state.handleToggleShowCardButtons}
        showQuestionId={state.showQuestionId}
        onToggleShowQuestionId={() => state.setShowQuestionId((prev) => !prev)}
        onResetAllHistory={state.handleResetAllHistory}
      />

      <QuestionFormModal
        isOpen={state.isModalOpen}
        onClose={() => state.setIsModalOpen(false)}
        questionId={state.selectedQuestion?._id}
        initialData={state.selectedQuestion}
        defaultSubject={
          state.filterSubject !== "All" ? state.filterSubject : state.subjectsList[0]?.name
        }
        defaultExamType={
          state.filterExamType !== "All" ? state.filterExamType : state.examTypesList[1]
        }
        onSuccess={() => {
          state.fetchQuestions();
        }}
      />

      {state.isAIModalOpen && (
        <AIQuestionImportModal
          isOpen={state.isAIModalOpen}
          onClose={() => state.setIsAIModalOpen(false)}
          defaultSubject={
            state.filterSubject === "All"
              ? state.subjectsList[0]?.name || "소프트웨어공학"
              : state.filterSubject
          }
          defaultExamType={
            state.filterExamType === "All"
              ? state.examTypesList[0] || "2024년 2회차"
              : state.filterExamType
          }
          subjectsList={state.subjectsList.map((s) => s.name)}
          examTypesList={state.examTypesList}
        />
      )}
    </div>
  );
}
