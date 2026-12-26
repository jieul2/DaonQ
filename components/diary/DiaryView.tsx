"use client";

import React, { useState } from "react";
import { useSession } from "next-auth/react";
import type { SaveStatus } from "@/components/common/SaveStatusIndicator";
import { ContextMenu } from "@/components/common/ContextMenu";
import { ShareResourceModal } from "@/components/common/ShareResourceModal";
import { useContextMenu } from "@/lib/hooks/useContextMenu";
import { DiaryHeader } from "./workspace/DiaryHeader";
import { DiarySection } from "./workspace/DiarySection";
import { NotesSection } from "./workspace/NotesSection";
import { DiaryFormModal } from "./workspace/modals/DiaryFormModal";
import { NoteFormModal } from "./workspace/modals/NoteFormModal";
import { ImageLightboxModal } from "./workspace/modals/ImageLightboxModal";
import { buildDiaryContextMenuView } from "./workspace/contextMenu";
import { useDiaryController } from "./workspace/useDiaryController";
import { useNotesController } from "./workspace/useNotesController";
import type { DiaryContextMenuTarget, DiaryTab, NoteItem } from "./workspace/types";
import { formatSavedTime } from "./workspace/utils";

export function DiaryView({ initialTab = "diary" }: { initialTab?: DiaryTab }) {
  const { data: session, status } = useSession();
  const [activeTab, setActiveTab] = useState<DiaryTab>(initialTab);
  const [searchQuery, setSearchQuery] = useState("");
  const [viewingImage, setViewingImage] = useState<string | null>(null);
  const [shareNoteTarget, setShareNoteTarget] = useState<NoteItem | null>(null);

  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [savedTimeStr, setSavedTimeStr] = useState<string>("");

  const markSaved = () => {
    setSavedTimeStr(formatSavedTime());
    setSaveStatus("saved");
  };
  const setSaving = () => setSaveStatus("saving");
  const setSaveError = () => setSaveStatus("error");

  const diaryCtrl = useDiaryController({
    status,
    searchQuery,
    markSaved,
    setSaving,
    setSaveError,
  });

  const notesCtrl = useNotesController({
    status,
    searchQuery,
    markSaved,
    setSaving,
    setSaveError,
  });

  const { menuState, openContextMenu, closeContextMenu } = useContextMenu<DiaryContextMenuTarget>();

  const contextMenuView = buildDiaryContextMenuView({
    target: menuState?.data ?? null,
    onToggleExpand: diaryCtrl.toggleExpand,
    onExportDiaryToNote: notesCtrl.handleExportDiaryToNote,
    onEditDiary: diaryCtrl.handleOpenEditModal,
    onSelectNote: notesCtrl.setSelectedNote,
    onEditNote: notesCtrl.handleOpenEditNoteModal,
    onCreateNote: notesCtrl.handleOpenCreateNoteModal,
    onDeleteNote: notesCtrl.handleDeleteNote,
  });

  return (
    <div className="flex flex-col w-full gap-space-lg text-on-surface">
      <DiaryHeader
        activeTab={activeTab}
        onTabChange={setActiveTab}
        saveStatus={saveStatus}
        savedTimeStr={savedTimeStr}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        diaryCount={diaryCtrl.filteredDiaries.length}
        allDiariesExpanded={diaryCtrl.allDiariesExpanded}
        onToggleExpandAll={diaryCtrl.handleToggleExpandAll}
        onOpenWriteDiary={diaryCtrl.handleOpenWriteModal}
        onOpenCreateNote={notesCtrl.handleOpenCreateNoteModal}
      />

      {activeTab === "diary" ? (
        <DiarySection
          isAuthenticated={Boolean(session)}
          isLoading={diaryCtrl.isLoading}
          diaries={diaryCtrl.filteredDiaries}
          expandedDiaryIds={diaryCtrl.expandedDiaryIds}
          onToggleExpand={diaryCtrl.toggleExpand}
          onExportToNote={notesCtrl.handleExportDiaryToNote}
          onEditDiary={diaryCtrl.handleOpenEditModal}
          onOpenWriteModal={diaryCtrl.handleOpenWriteModal}
          onViewImage={setViewingImage}
          onContextMenu={openContextMenu}
        />
      ) : (
        <NotesSection
          notes={notesCtrl.notes}
          filteredNotes={notesCtrl.filteredNotes}
          folders={notesCtrl.dynamicFolders}
          selectedFolder={notesCtrl.selectedFolder}
          onSelectFolder={notesCtrl.setSelectedFolder}
          selectedNote={notesCtrl.selectedNote}
          onSelectNote={notesCtrl.setSelectedNote}
          isLoadingNotes={notesCtrl.isLoadingNotes}
          searchQuery={searchQuery}
          copiedNoteId={notesCtrl.copiedNoteId}
          onCopyNote={notesCtrl.handleCopyNote}
          onOpenCreateNote={notesCtrl.handleOpenCreateNoteModal}
          onOpenEditNote={notesCtrl.handleOpenEditNoteModal}
          onDeleteNote={notesCtrl.handleDeleteNote}
          onShareNote={setShareNoteTarget}
          onCloneNote={notesCtrl.handleCloneNote}
          onContextMenu={openContextMenu}
        />
      )}

      {diaryCtrl.showWriteModal && (
        <DiaryFormModal
          mode="create"
          weather={diaryCtrl.weather}
          onWeatherChange={diaryCtrl.setWeather}
          title={diaryCtrl.title}
          onTitleChange={diaryCtrl.setTitle}
          content={diaryCtrl.content}
          onContentChange={diaryCtrl.setContent}
          images={diaryCtrl.images}
          onRemoveImage={(idx) =>
            diaryCtrl.setImages((prev) => prev.filter((_, i) => i !== idx))
          }
          onUploadImages={diaryCtrl.handleUploadCreateImages}
          isUploading={diaryCtrl.isUploading}
          isSubmitting={diaryCtrl.isSubmitting}
          onClose={() => diaryCtrl.setShowWriteModal(false)}
          onSubmit={diaryCtrl.handleCreateDiary}
        />
      )}

      {diaryCtrl.editingDiary && (
        <DiaryFormModal
          mode="edit"
          weather={diaryCtrl.editWeather}
          onWeatherChange={diaryCtrl.setEditWeather}
          title={diaryCtrl.editTitle}
          onTitleChange={diaryCtrl.setEditTitle}
          content={diaryCtrl.editContent}
          onContentChange={diaryCtrl.setEditContent}
          images={diaryCtrl.editImages}
          onRemoveImage={(idx) =>
            diaryCtrl.setEditImages((prev) => prev.filter((_, i) => i !== idx))
          }
          onUploadImages={diaryCtrl.handleUploadEditImages}
          isUploading={diaryCtrl.isEditUploading}
          isSubmitting={diaryCtrl.isEditSubmitting}
          onClose={() => diaryCtrl.setEditingDiary(null)}
          onSubmit={diaryCtrl.handleEditSubmit}
        />
      )}

      {viewingImage && (
        <ImageLightboxModal imageUrl={viewingImage} onClose={() => setViewingImage(null)} />
      )}

      {notesCtrl.showNoteModal && (
        <NoteFormModal
          isEditing={Boolean(notesCtrl.editingNote)}
          folders={notesCtrl.dynamicFolders}
          noteFolder={notesCtrl.noteFolder}
          onFolderChange={notesCtrl.setNoteFolder}
          noteCustomFolder={notesCtrl.noteCustomFolder}
          onCustomFolderChange={notesCtrl.setNoteCustomFolder}
          noteTitle={notesCtrl.noteTitle}
          onTitleChange={notesCtrl.setNoteTitle}
          noteTagInput={notesCtrl.noteTagInput}
          onTagInputChange={notesCtrl.setNoteTagInput}
          noteTags={notesCtrl.noteTags}
          onAddTag={notesCtrl.handleAddNoteTag}
          onRemoveTag={notesCtrl.handleRemoveNoteTag}
          noteContent={notesCtrl.noteContent}
          onContentChange={notesCtrl.setNoteContent}
          isSubmitting={notesCtrl.isNoteSubmitting}
          onClose={() => notesCtrl.setShowNoteModal(false)}
          onSubmit={notesCtrl.handleSaveNote}
        />
      )}

      <ContextMenu
        isOpen={Boolean(menuState)}
        x={menuState?.x ?? 0}
        y={menuState?.y ?? 0}
        onClose={closeContextMenu}
        header={contextMenuView.header}
        sections={contextMenuView.sections}
      />

      <ShareResourceModal
        isOpen={Boolean(shareNoteTarget)}
        resourceType="note"
        resourceKey={shareNoteTarget?._id || ""}
        resourceTitle={shareNoteTarget?.title || ""}
        onClose={() => setShareNoteTarget(null)}
      />
    </div>
  );
}
