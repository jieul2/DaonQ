"use client";

import React from "react";
import { toast } from "@/lib/toast";
import { CollaborationShareModal } from "@/components/collaboration/CollaborationShareModal";
import type {
  ErdTable,
  ExportFormat,
  ProjectSummary,
  RevisionSnapshot,
} from "./types";
import { TableModal } from "./modals/TableModal";
import { RelationModal } from "./modals/RelationModal";
import { CommitModal } from "./modals/CommitModal";
import { ExportModal } from "./modals/ExportModal";
import { NewProjectModal } from "./modals/NewProjectModal";
import { ProjectListModal } from "./modals/ProjectListModal";
import { RevisionDiffModal } from "./modals/RevisionDiffModal";

interface ErdModalsHostProps {
  specId: string | null;
  projectTitle: string;
  projectsList: ProjectSummary[];
  tables: ErdTable[];
  relationsCount: number;
  functionalSpecsCount: number;
  apiSpecsCount: number;
  isTableModalOpen: boolean;
  editingTable: ErdTable | null;
  tableFormName: string;
  tableFormComment: string;
  tableFormColor: string;
  onTableFormNameChange: (v: string) => void;
  onTableFormCommentChange: (v: string) => void;
  onTableFormColorChange: (v: string) => void;
  onSaveTable: () => void;
  onCloseTableModal: () => void;
  isRelationModalOpen: boolean;
  relFromTable: string;
  relFromField: string;
  relToTable: string;
  relToField: string;
  relType: "1:1" | "1:N" | "N:M";
  relComment: string;
  onRelFromTableChange: (tId: string) => void;
  onRelFromFieldChange: (fId: string) => void;
  onRelToTableChange: (tId: string) => void;
  onRelToFieldChange: (fId: string) => void;
  onRelTypeChange: (t: "1:1" | "1:N" | "N:M") => void;
  onRelCommentChange: (c: string) => void;
  onSaveRelation: () => void;
  onCloseRelationModal: () => void;
  isCommitModalOpen: boolean;
  commitVersionInput: string;
  commitMessageInput: string;
  onCommitVersionChange: (v: string) => void;
  onCommitMessageChange: (v: string) => void;
  onCommitRevision: () => void;
  onCloseCommitModal: () => void;
  isExportModalOpen: boolean;
  exportFormat: ExportFormat;
  exportCode: string;
  onExportFormatChange: (f: ExportFormat) => void;
  onCopyCode: () => void;
  onDownloadFile: () => void;
  onCloseExportModal: () => void;
  isNewProjectModalOpen: boolean;
  newProjectTitle: string;
  newProjectDesc: string;
  newProjectTemplate: "blank" | "sample";
  onNewProjectTitleChange: (v: string) => void;
  onNewProjectDescChange: (v: string) => void;
  onNewProjectTemplateChange: (t: "blank" | "sample") => void;
  onCreateNewProject: (e: React.FormEvent) => void;
  onCloseNewProjectModal: () => void;
  isProjectListModalOpen: boolean;
  onSelectProject: (id: string) => void;
  onDeleteProject: (id: string, title: string) => void;
  onOpenNewProjectModal: () => void;
  onCloseProjectListModal: () => void;
  selectedRevisionForDiff: RevisionSnapshot | null;
  onRollback: (rev: RevisionSnapshot) => void;
  onCloseRevisionDiff: () => void;
  isShareModalOpen: boolean;
  onCloseShareModal: () => void;
  onRefreshProjects: () => void;
}

export function ErdModalsHost(p: ErdModalsHostProps) {
  return (
    <>
      <TableModal
        isOpen={p.isTableModalOpen}
        editingTable={p.editingTable}
        name={p.tableFormName}
        comment={p.tableFormComment}
        color={p.tableFormColor}
        onNameChange={p.onTableFormNameChange}
        onCommentChange={p.onTableFormCommentChange}
        onColorChange={p.onTableFormColorChange}
        onSave={p.onSaveTable}
        onClose={p.onCloseTableModal}
      />

      <RelationModal
        isOpen={p.isRelationModalOpen}
        tables={p.tables}
        fromTable={p.relFromTable}
        fromField={p.relFromField}
        toTable={p.relToTable}
        toField={p.relToField}
        relType={p.relType}
        comment={p.relComment}
        onFromTableChange={p.onRelFromTableChange}
        onFromFieldChange={p.onRelFromFieldChange}
        onToTableChange={p.onRelToTableChange}
        onToFieldChange={p.onRelToFieldChange}
        onRelTypeChange={p.onRelTypeChange}
        onCommentChange={p.onRelCommentChange}
        onSave={p.onSaveRelation}
        onClose={p.onCloseRelationModal}
      />

      <CommitModal
        isOpen={p.isCommitModalOpen}
        version={p.commitVersionInput}
        message={p.commitMessageInput}
        tableCount={p.tables.length}
        relationCount={p.relationsCount}
        functionalSpecsCount={p.functionalSpecsCount}
        apiSpecsCount={p.apiSpecsCount}
        onVersionChange={p.onCommitVersionChange}
        onMessageChange={p.onCommitMessageChange}
        onCommit={p.onCommitRevision}
        onClose={p.onCloseCommitModal}
      />

      <ExportModal
        isOpen={p.isExportModalOpen}
        format={p.exportFormat}
        code={p.exportCode}
        onFormatChange={p.onExportFormatChange}
        onCopy={p.onCopyCode}
        onDownload={p.onDownloadFile}
        onClose={p.onCloseExportModal}
      />

      <NewProjectModal
        isOpen={p.isNewProjectModalOpen}
        title={p.newProjectTitle}
        description={p.newProjectDesc}
        template={p.newProjectTemplate}
        onTitleChange={p.onNewProjectTitleChange}
        onDescriptionChange={p.onNewProjectDescChange}
        onTemplateChange={p.onNewProjectTemplateChange}
        onSubmit={p.onCreateNewProject}
        onClose={p.onCloseNewProjectModal}
      />

      <ProjectListModal
        isOpen={p.isProjectListModalOpen}
        projectsList={p.projectsList}
        currentProjectId={p.specId}
        onSelectProject={(id) => {
          p.onSelectProject(id);
          p.onCloseProjectListModal();
          toast.success("프로젝트를 불러왔습니다.");
        }}
        onDeleteProject={p.onDeleteProject}
        onOpenNewProjectModal={p.onOpenNewProjectModal}
        onClose={p.onCloseProjectListModal}
      />

      <RevisionDiffModal
        revision={p.selectedRevisionForDiff}
        onRollback={p.onRollback}
        onClose={p.onCloseRevisionDiff}
      />

      {p.specId && (
        <CollaborationShareModal
          isOpen={p.isShareModalOpen}
          onClose={p.onCloseShareModal}
          moduleType="erd"
          targetId={p.specId}
          targetTitle={p.projectTitle}
          onChanged={p.onRefreshProjects}
        />
      )}
    </>
  );
}
