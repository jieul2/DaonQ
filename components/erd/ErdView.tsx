"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useMounted } from "@/lib/hooks/useMounted";
import { toast } from "@/lib/toast";
import { SaveStatus } from "@/components/common/SaveStatusIndicator";
import {
  ErdTable,
  ErdRelation,
  FunctionalSpecItem,
  ApiSpecItem,
  RevisionSnapshot,
  ErdTab,
  ProjectSummary,
} from "./types";
import { ErdGallery } from "./ErdGallery";
import { ErdHeader } from "./ErdHeader";
import { ErdCanvas } from "./ErdCanvas";
import { ErdSpecsSection } from "./ErdSpecsSection";
import { ErdHistoryTab } from "./ErdHistoryTab";
import { ErdModalsHost } from "./ErdModalsHost";
import { useErdCanvasHandlers } from "./useErdCanvasHandlers";
import { useErdExportAndRevisions } from "./useErdExportAndRevisions";
import { useErdProjectCrud } from "./useErdProjectCrud";
import { NewProjectModal } from "./modals/NewProjectModal";
import {
  SAMPLE_STARTER_TABLES,
  SAMPLE_STARTER_RELATIONS,
  SAMPLE_ARCHITECTURE_MD,
  SAMPLE_FUNCTIONAL_SPECS,
  SAMPLE_API_SPECS,
} from "./erdPresets";

export function ErdView() {
  const mounted = useMounted();
  const { data: session } = useSession();
  const userEmail = session?.user?.email;

  const router = useRouter();
  const searchParams = useSearchParams();
  const queryId = searchParams.get("id");
  const [projectSearchQuery, setProjectSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<ErdTab>("erd");

  const [projectsList, setProjectsList] = useState<ProjectSummary[]>([]);

  const [specId, setSpecId] = useState<string | null>(null);
  const [projectTitle, setProjectTitle] = useState("무제 프로젝트 명세서");
  const [projectDescription, setProjectDescription] = useState("");
  const [projectVersion, setProjectVersion] = useState("1.0.0");
  const [projectStatus, setProjectStatus] = useState<"draft" | "in_progress" | "reviewed" | "approved">("in_progress");

  const [tables, setTables] = useState<ErdTable[]>(SAMPLE_STARTER_TABLES);
  const [relations, setRelations] = useState<ErdRelation[]>(SAMPLE_STARTER_RELATIONS);
  const [architectureMd, setArchitectureMd] = useState<string>(SAMPLE_ARCHITECTURE_MD);
  const [functionalSpecs, setFunctionalSpecs] = useState<FunctionalSpecItem[]>(SAMPLE_FUNCTIONAL_SPECS);
  const [apiSpecs, setApiSpecs] = useState<ApiSpecItem[]>(SAMPLE_API_SPECS);
  const [revisions, setRevisions] = useState<RevisionSnapshot[]>([]);

  const [pan, setPan] = useState({ x: 80, y: 80 });
  const [zoom, setZoom] = useState(1);

  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [savedTimeStr, setSavedTimeStr] = useState<string | null>(null);
  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);

  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  const fetchProjectsList = useCallback(async () => {
    if (!userEmail) return [];
    try {
      const res = await fetch("/api/erd");
      if (res.ok) {
        const list = await res.json();
        if (Array.isArray(list)) {
          setProjectsList(list);
          return list;
        }
      }
    } catch (e) {
      console.error("Failed to fetch project specs:", e);
    }
    return [];
  }, [userEmail]);

  const loadProjectById = useCallback(
    async (id: string) => {
      try {
        setSaveStatus("saving");
        const res = await fetch(`/api/erd?id=${id}`);
        if (res.ok) {
          const doc = await res.json();
          setSpecId(doc._id);
          setProjectTitle(doc.title || "무제 프로젝트");
          setProjectDescription(doc.description || "");
          setProjectVersion(doc.version || "1.0.0");
          setProjectStatus(doc.status || "in_progress");
          setTables(Array.isArray(doc.tables) ? doc.tables : []);
          setRelations(Array.isArray(doc.relations) ? doc.relations : []);
          setArchitectureMd(doc.architectureMd || "");
          setFunctionalSpecs(Array.isArray(doc.functionalSpecs) ? doc.functionalSpecs : []);
          setApiSpecs(Array.isArray(doc.apiSpecs) ? doc.apiSpecs : []);
          setRevisions(Array.isArray(doc.revisions) ? doc.revisions : []);
          setSaveStatus("saved");
          setSavedTimeStr(new Date().toLocaleTimeString());
        } else {
          toast.error("프로젝트 데이터를 불러오지 못했습니다.");
          router.push("/erd");
        }
      } catch (e) {
        console.error("Failed to load project spec:", e);
        setSaveStatus("idle");
      }
    },
    [router]
  );

  useEffect(() => {
    if (!mounted || !userEmail) return;
    let ignore = false;
    async function loadList() {
      try {
        const res = await fetch("/api/erd");
        if (res.ok && !ignore) {
          const list = await res.json();
          if (Array.isArray(list)) setProjectsList(list);
        }
      } catch (e) {
        console.error("Failed to fetch project specs:", e);
      }
    }
    loadList();
    return () => {
      ignore = true;
    };
  }, [mounted, userEmail]);

  useEffect(() => {
    if (!mounted || !userEmail || !queryId) return;
    let ignore = false;
    async function loadDoc() {
      try {
        const res = await fetch(`/api/erd?id=${queryId}`);
        if (res.ok && !ignore) {
          const doc = await res.json();
          setSpecId(doc._id);
          setProjectTitle(doc.title || "무제 프로젝트");
          setProjectDescription(doc.description || "");
          setProjectVersion(doc.version || "1.0.0");
          setProjectStatus(doc.status || "in_progress");
          setTables(Array.isArray(doc.tables) ? doc.tables : []);
          setRelations(Array.isArray(doc.relations) ? doc.relations : []);
          setArchitectureMd(doc.architectureMd || "");
          setFunctionalSpecs(Array.isArray(doc.functionalSpecs) ? doc.functionalSpecs : []);
          setApiSpecs(Array.isArray(doc.apiSpecs) ? doc.apiSpecs : []);
          setRevisions(Array.isArray(doc.revisions) ? doc.revisions : []);
          setSaveStatus("saved");
          setSavedTimeStr(new Date().toLocaleTimeString());
        } else if (!ignore) {
          toast.error("프로젝트 데이터를 불러오지 못했습니다.");
          router.push("/erd");
        }
      } catch (e) {
        console.error("Failed to load project spec:", e);
        if (!ignore) setSaveStatus("idle");
      }
    }
    loadDoc();
    return () => {
      ignore = true;
    };
  }, [mounted, userEmail, queryId, router]);

  useEffect(() => {
    if (!queryId || activeTab !== "erd") return;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        e.stopPropagation();
        const delta = e.deltaY < 0 ? 0.08 : -0.08;
        setZoom((z) => Math.min(2.5, Math.max(0.3, Number((z + delta).toFixed(2)))));
      }
    };
    window.addEventListener("wheel", onWheel, { passive: false, capture: true });
    return () => {
      window.removeEventListener("wheel", onWheel, { capture: true });
    };
  }, [queryId, activeTab]);

  const saveProjectData = useCallback(
    async (
      currentTables: ErdTable[],
      currentRelations: ErdRelation[],
      currentArch: string,
      currentFunc: FunctionalSpecItem[],
      currentApi: ApiSpecItem[]
    ) => {
      if (!userEmail) return;
      setSaveStatus("saving");
      try {
        const res = await fetch("/api/erd", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: specId,
            title: projectTitle,
            description: projectDescription,
            version: projectVersion,
            status: projectStatus,
            tables: currentTables,
            relations: currentRelations,
            architectureMd: currentArch,
            functionalSpecs: currentFunc,
            apiSpecs: currentApi,
          }),
        });
        if (res.ok) {
          setSaveStatus("saved");
          setSavedTimeStr(new Date().toLocaleTimeString());
        } else {
          setSaveStatus("idle");
        }
      } catch (err) {
        console.error("Autosave ERD failed:", err);
        setSaveStatus("idle");
      }
    },
    [userEmail, specId, projectTitle, projectDescription, projectVersion, projectStatus]
  );

  const triggerAutoSave = useCallback(
    (
      currentTables: ErdTable[],
      currentRelations: ErdRelation[],
      currentArch: string,
      currentFunc: FunctionalSpecItem[],
      currentApi: ApiSpecItem[]
    ) => {
      setSaveStatus("saving");
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = setTimeout(() => {
        saveProjectData(currentTables, currentRelations, currentArch, currentFunc, currentApi);
      }, 1000);
    },
    [saveProjectData]
  );

  const canvasHandlers = useErdCanvasHandlers({
    tables,
    relations,
    architectureMd,
    functionalSpecs,
    apiSpecs,
    pan,
    zoom,
    setTables,
    setRelations,
    setPan,
    setZoom,
    triggerAutoSave,
  });

  const projectCrud = useErdProjectCrud({
    router,
    specId,
    queryId,
    fetchProjectsList,
    setTables,
    setRelations,
    setArchitectureMd,
    setFunctionalSpecs,
    setApiSpecs,
    triggerAutoSave,
  });

  const exportRev = useErdExportAndRevisions({
    specId,
    projectTitle,
    projectVersion,
    tables,
    relations,
    architectureMd,
    functionalSpecs,
    apiSpecs,
    revisions,
    setProjectVersion,
    setTables,
    setRelations,
    setArchitectureMd,
    setFunctionalSpecs,
    setApiSpecs,
    setRevisions,
    triggerAutoSave,
  });

  if (!queryId) {
    return (
      <>
        <ErdGallery
          projectsList={projectsList}
          searchQuery={projectSearchQuery}
          onSearchChange={setProjectSearchQuery}
          onSelectProject={(id) => router.push(`/erd?id=${id}`)}
          onOpenNewProjectModal={() => projectCrud.setIsNewProjectModalOpen(true)}
          onDeleteProject={projectCrud.handleDeleteProject}
        />
        <NewProjectModal
          isOpen={projectCrud.isNewProjectModalOpen}
          title={projectCrud.newProjectTitle}
          description={projectCrud.newProjectDesc}
          template={projectCrud.newProjectTemplate}
          onTitleChange={projectCrud.setNewProjectTitle}
          onDescriptionChange={projectCrud.setNewProjectDesc}
          onTemplateChange={projectCrud.setNewProjectTemplate}
          onSubmit={projectCrud.handleCreateNewProject}
          onClose={() => projectCrud.setIsNewProjectModalOpen(false)}
        />
      </>
    );
  }

  return (
    <div className="w-full space-y-4 pb-16 text-on-surface select-none">
      <ErdHeader
        projectTitle={projectTitle}
        projectVersion={projectVersion}
        projectDescription={projectDescription}
        tableCount={tables.length}
        relationCount={relations.length}
        projectsCount={projectsList.length}
        revisionsCount={revisions.length}
        activeTab={activeTab}
        saveStatus={saveStatus}
        savedTimeStr={savedTimeStr}
        onBackToList={() => router.push("/erd")}
        onOpenProjectListModal={() => projectCrud.setIsProjectListModalOpen(true)}
        onOpenNewProjectModal={() => projectCrud.setIsNewProjectModalOpen(true)}
        onOpenCommitModal={() => {
          exportRev.setCommitVersionInput(projectVersion);
          exportRev.setIsCommitModalOpen(true);
        }}
        onOpenExportModal={() => exportRev.setIsExportModalOpen(true)}
        onOpenShareModal={() => setIsShareModalOpen(true)}
        onLoadSampleTemplate={projectCrud.handleLoadSampleTemplate}
        onChangeTab={setActiveTab}
      />

      {activeTab === "erd" && (
        <ErdCanvas
          tables={tables}
          relations={relations}
          pan={pan}
          zoom={zoom}
          onPanChange={setPan}
          onZoomChange={setZoom}
          onAddTable={canvasHandlers.handleOpenAddTableModal}
          onAddRelation={canvasHandlers.handleOpenAddRelationModal}
          onResetView={() => {
            setZoom(1);
            setPan({ x: 80, y: 80 });
          }}
          onEditTable={canvasHandlers.handleEditTable}
          onDeleteTable={canvasHandlers.handleDeleteTable}
          onAddField={canvasHandlers.handleAddField}
          onUpdateField={canvasHandlers.handleUpdateField}
          onDeleteField={canvasHandlers.handleDeleteField}
          onDeleteRelation={canvasHandlers.handleDeleteRelation}
          onUpdateTablePos={canvasHandlers.handleUpdateTablePos}
          onDragEnd={canvasHandlers.handleTableDragEnd}
          onAutoLayout={canvasHandlers.handleAutoLayout}
          onDuplicateTable={canvasHandlers.handleDuplicateTable}
          onChangeTableColor={canvasHandlers.handleChangeTableColor}
          onConnectRelation={canvasHandlers.handleConnectRelation}
          onToggleRelationType={canvasHandlers.handleToggleRelationType}
        />
      )}

      {activeTab === "specs" && (
        <ErdSpecsSection
          tables={tables}
          relations={relations}
          architectureMd={architectureMd}
          functionalSpecs={functionalSpecs}
          apiSpecs={apiSpecs}
          onArchitectureMdChange={setArchitectureMd}
          onFunctionalSpecsChange={setFunctionalSpecs}
          onApiSpecsChange={setApiSpecs}
          onAutoSave={triggerAutoSave}
        />
      )}

      {activeTab === "history" && (
        <ErdHistoryTab
          revisions={revisions}
          onSelectRevisionForDiff={exportRev.setSelectedRevisionForDiff}
          onRollback={exportRev.handleRollback}
        />
      )}

      <ErdModalsHost
        specId={specId}
        projectTitle={projectTitle}
        projectsList={projectsList}
        tables={tables}
        relationsCount={relations.length}
        functionalSpecsCount={functionalSpecs.length}
        apiSpecsCount={apiSpecs.length}
        isTableModalOpen={canvasHandlers.isTableModalOpen}
        editingTable={canvasHandlers.editingTable}
        tableFormName={canvasHandlers.tableFormName}
        tableFormComment={canvasHandlers.tableFormComment}
        tableFormColor={canvasHandlers.tableFormColor}
        onTableFormNameChange={canvasHandlers.setTableFormName}
        onTableFormCommentChange={canvasHandlers.setTableFormComment}
        onTableFormColorChange={canvasHandlers.setTableFormColor}
        onSaveTable={canvasHandlers.handleSaveTable}
        onCloseTableModal={() => canvasHandlers.setIsTableModalOpen(false)}
        isRelationModalOpen={canvasHandlers.isRelationModalOpen}
        relFromTable={canvasHandlers.relFromTable}
        relFromField={canvasHandlers.relFromField}
        relToTable={canvasHandlers.relToTable}
        relToField={canvasHandlers.relToField}
        relType={canvasHandlers.relType}
        relComment={canvasHandlers.relComment}
        onRelFromTableChange={(tId) => {
          canvasHandlers.setRelFromTable(tId);
          const t = tables.find((tb) => tb.id === tId);
          if (t && t.fields[0]) canvasHandlers.setRelFromField(t.fields[0].id);
        }}
        onRelFromFieldChange={canvasHandlers.setRelFromField}
        onRelToTableChange={(tId) => {
          canvasHandlers.setRelToTable(tId);
          const t = tables.find((tb) => tb.id === tId);
          if (t && t.fields[0]) canvasHandlers.setRelToField(t.fields[0].id);
        }}
        onRelToFieldChange={canvasHandlers.setRelToField}
        onRelTypeChange={canvasHandlers.setRelType}
        onRelCommentChange={canvasHandlers.setRelComment}
        onSaveRelation={canvasHandlers.handleSaveRelation}
        onCloseRelationModal={() => canvasHandlers.setIsRelationModalOpen(false)}
        isCommitModalOpen={exportRev.isCommitModalOpen}
        commitVersionInput={exportRev.commitVersionInput}
        commitMessageInput={exportRev.commitMessageInput}
        onCommitVersionChange={exportRev.setCommitVersionInput}
        onCommitMessageChange={exportRev.setCommitMessageInput}
        onCommitRevision={exportRev.handleCommitRevision}
        onCloseCommitModal={() => exportRev.setIsCommitModalOpen(false)}
        isExportModalOpen={exportRev.isExportModalOpen}
        exportFormat={exportRev.exportFormat}
        exportCode={exportRev.exportCode}
        onExportFormatChange={exportRev.setExportFormat}
        onCopyCode={exportRev.handleCopyCode}
        onDownloadFile={exportRev.handleDownloadFile}
        onCloseExportModal={() => exportRev.setIsExportModalOpen(false)}
        isNewProjectModalOpen={projectCrud.isNewProjectModalOpen}
        newProjectTitle={projectCrud.newProjectTitle}
        newProjectDesc={projectCrud.newProjectDesc}
        newProjectTemplate={projectCrud.newProjectTemplate}
        onNewProjectTitleChange={projectCrud.setNewProjectTitle}
        onNewProjectDescChange={projectCrud.setNewProjectDesc}
        onNewProjectTemplateChange={projectCrud.setNewProjectTemplate}
        onCreateNewProject={projectCrud.handleCreateNewProject}
        onCloseNewProjectModal={() => projectCrud.setIsNewProjectModalOpen(false)}
        isProjectListModalOpen={projectCrud.isProjectListModalOpen}
        onSelectProject={loadProjectById}
        onDeleteProject={projectCrud.handleDeleteProject}
        onOpenNewProjectModal={() => projectCrud.setIsNewProjectModalOpen(true)}
        onCloseProjectListModal={() => projectCrud.setIsProjectListModalOpen(false)}
        selectedRevisionForDiff={exportRev.selectedRevisionForDiff}
        onRollback={exportRev.handleRollback}
        onCloseRevisionDiff={() => exportRev.setSelectedRevisionForDiff(null)}
        isShareModalOpen={isShareModalOpen}
        onCloseShareModal={() => setIsShareModalOpen(false)}
        onRefreshProjects={fetchProjectsList}
      />
    </div>
  );
}
