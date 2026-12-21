"use client";

import { CollectionSidebar } from "./database/CollectionSidebar";
import { DatabaseHeader } from "./database/DatabaseHeader";
import { DocumentExplorer } from "./database/DocumentExplorer";
import { DocumentDeleteModal } from "./database/modals/DocumentDeleteModal";
import { DocumentEditModal } from "./database/modals/DocumentEditModal";
import { DocumentInspectModal } from "./database/modals/DocumentInspectModal";
import { useAdminDatabase } from "./database/useAdminDatabase";

export function AdminDatabaseModule() {
  const db = useAdminDatabase();

  return (
    <div className="w-full space-y-6 pb-20">
      <DatabaseHeader
        collectionsCount={db.collections.length}
        totalAllDocuments={db.totalAllDocuments}
        selectedCollectionTotal={db.totalCount}
        isLoadingCollections={db.isLoadingCollections}
        isLoadingDocs={db.isLoadingDocs}
        onRefresh={db.handleRefreshAll}
        onCreate={db.handleOpenCreateModal}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <CollectionSidebar
          collections={db.filteredCollections}
          selectedCollection={db.selectedCollection}
          categoryFilter={db.categoryFilter}
          collectionSearch={db.collectionSearch}
          isLoadingCollections={db.isLoadingCollections}
          onSelectCollection={db.handleSelectCollection}
          onCategoryFilterChange={db.setCategoryFilter}
          onCollectionSearchChange={db.setCollectionSearch}
        />

        <DocumentExplorer
          selectedCollection={db.selectedCollection}
          currentMeta={db.currentMeta}
          documents={db.documents}
          displayColumns={db.displayColumns}
          totalCount={db.totalCount}
          currentPage={db.currentPage}
          totalPages={db.totalPages}
          pageSize={db.pageSize}
          docSearchQuery={db.docSearchQuery}
          viewMode={db.viewMode}
          isLoadingDocs={db.isLoadingDocs}
          onViewModeChange={db.setViewMode}
          onPageSizeChange={db.handlePageSizeChange}
          onDocSearchChange={db.handleDocSearchChange}
          onPageChange={db.setCurrentPage}
          onRefreshDocs={db.loadDocuments}
          onCreateDoc={db.handleOpenCreateModal}
          onCopy={db.handleCopyText}
          onInspect={db.setInspectDoc}
          onEdit={db.handleOpenEditModal}
          onDelete={db.handleOpenDeleteModal}
        />
      </div>

      <DocumentInspectModal
        collectionName={db.selectedCollection}
        document={db.inspectDoc}
        onClose={() => db.setInspectDoc(null)}
        onCopy={db.handleCopyText}
        onEdit={db.handleOpenEditModal}
      />

      <DocumentEditModal
        collectionName={db.selectedCollection}
        modalState={db.editDocModal}
        isSubmitting={db.isSubmitting}
        onClose={db.handleCloseEditModal}
        onJsonChange={db.handleJsonChange}
        onLoadTemplate={db.handleLoadDefaultTemplate}
        onPrettify={db.handlePrettifyJson}
        onSubmit={db.handleSubmitDocument}
      />

      <DocumentDeleteModal
        collectionName={db.selectedCollection}
        target={db.deleteTargetDoc}
        isSubmitting={db.isSubmitting}
        onClose={db.handleCloseDeleteModal}
        onConfirm={db.handleConfirmDelete}
      />
    </div>
  );
}
