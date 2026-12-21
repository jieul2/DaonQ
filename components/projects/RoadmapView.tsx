"use client";

import React, { useState, useMemo, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useTheme } from "next-themes";
import { RoadmapItem, RoadmapComment, BacklogItem } from "@/lib/roadmapTypes";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import { CollaborationShareModal } from "@/components/collaboration/CollaborationShareModal";
import { ContextMenu } from "@/components/common/ContextMenu";
import { THEME_LIST } from "@/lib/themes/themeList";
import { INITIAL_ROADMAP } from "./roadmap/types";
import {
  buildTimelineDays,
  buildWeeksGroup,
  generateId,
  getMonthLabel,
} from "./roadmap/timelineUtils";
import { useRoadmapData } from "./roadmap/useRoadmapData";
import { useGanttDragAndResize } from "./roadmap/useGanttDragAndResize";
import { useRoadmapContextMenu } from "./roadmap/useRoadmapContextMenu";
import { ProjectListView } from "./roadmap/ProjectListView";
import { RoadmapHeader } from "./roadmap/RoadmapHeader";
import { ProjectDetailCard } from "./roadmap/ProjectDetailCard";
import { GanttTimeline } from "./roadmap/GanttTimeline";
import { CommentsDrawer } from "./roadmap/modals/CommentsDrawer";
import { ProjectPeriodModal } from "./roadmap/modals/ProjectPeriodModal";
import { RoadmapItemModal } from "./roadmap/modals/RoadmapItemModal";

export function RoadmapView() {
  const { data: session } = useSession();
  const userEmail = session?.user?.email || "";
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryId = searchParams.get("id");
  const isMilestonesViewOpen = !!queryId;

  // 모달 · 드로어 상태
  const [isDateModalOpen, setIsDateModalOpen] = useState(false);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [activeCommentItemId, setActiveCommentItemId] = useState<string | null>(null);

  // 입력 폼 상태
  const [editStartDate, setEditStartDate] = useState(INITIAL_ROADMAP.startDate);
  const [editEndDate, setEditEndDate] = useState(INITIAL_ROADMAP.endDate);
  const [itemTitle, setItemTitle] = useState("");
  const [itemStartDate, setItemStartDate] = useState("2026-10-19");
  const [itemEndDate, setItemEndDate] = useState("2026-10-23");
  const [itemColor, setItemColor] = useState("#0284c7");
  const [newCommentText, setNewCommentText] = useState("");

  // 검색 및 탭 상태
  const [itemSearchQuery, setItemSearchQuery] = useState("");
  const [backlogModalSearch, setBacklogModalSearch] = useState("");
  const [itemInputTab, setItemInputTab] = useState<"direct" | "backlog">("direct");
  const [dayWidth, setDayWidth] = useState(58);

  const syncEditDates = useCallback((start: string, end: string) => {
    setEditStartDate(start);
    setEditEndDate(end);
  }, []);

  const {
    roadmap,
    backlogList,
    sharedRoadmapIds,
    confirmedProjects,
    completedProjects,
    activeProject,
    saveStatus,
    savedTimeStr,
    refreshBacklogs,
    persistRoadmap,
    handleCompleteProject,
    handleRestoreProject,
  } = useRoadmapData({
    userEmail,
    selectedProjectId: queryId,
    onSyncEditDates: syncEditDates,
  });

  const { theme } = useTheme();
  const isDark = useMemo(() => {
    const current = THEME_LIST.find((t) => t.id === theme);
    return current ? current.type === "dark" : false;
  }, [theme]);

  const timelineDays = useMemo(
    () => buildTimelineDays(roadmap.startDate, roadmap.endDate),
    [roadmap.startDate, roadmap.endDate]
  );

  const currentMonthStr = useMemo(() => getMonthLabel(timelineDays), [timelineDays]);
  const weeksGroup = useMemo(() => buildWeeksGroup(timelineDays), [timelineDays]);

  const filteredRoadmapItems = useMemo(() => {
    if (!itemSearchQuery.trim()) return roadmap.items;
    const q = itemSearchQuery.toLowerCase().trim();
    return roadmap.items.filter((it) => it.title.toLowerCase().includes(q));
  }, [roadmap.items, itemSearchQuery]);

  const ganttDrag = useGanttDragAndResize({
    roadmap,
    timelineDays,
    dayWidth,
    persistRoadmap,
  });

  const handleOpenProject = useCallback(
    (projectId: string) => {
      router.push(`/projects?id=${encodeURIComponent(projectId)}`);
    },
    [router]
  );

  const handleOpenCreateItem = useCallback(() => {
    refreshBacklogs();
    setEditingItemId(null);
    setItemTitle("");
    setItemStartDate("2026-10-19");
    setItemEndDate("2026-10-23");
    setItemColor("#0284c7");
    setItemInputTab("direct");
    setBacklogModalSearch("");
    setIsItemModalOpen(true);
  }, [refreshBacklogs]);

  const handleOpenEditItem = useCallback((item: RoadmapItem) => {
    setEditingItemId(item.id);
    setItemTitle(item.title);
    setItemStartDate(item.startDate);
    setItemEndDate(item.endDate);
    setItemColor(item.color || "#0284c7");
    setIsItemModalOpen(true);
  }, []);

  const handleDeleteItem = useCallback(
    async (itemId: string) => {
      const ok = await alertModal.confirm("해당 로드맵 항목을 삭제하시겠습니까?", "마일스톤 삭제");
      if (ok) {
        const updatedItems = roadmap.items.filter((it) => it.id !== itemId);
        persistRoadmap({ ...roadmap, items: updatedItems });
        toast.success("마일스톤 항목을 삭제했습니다.");
      }
    },
    [roadmap, persistRoadmap]
  );

  const handleSaveProjectPeriod = (e: React.FormEvent) => {
    e.preventDefault();
    persistRoadmap({ ...roadmap, startDate: editStartDate, endDate: editEndDate });
    setIsDateModalOpen(false);
  };

  const handleSaveItemSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemTitle.trim()) return;

    if (editingItemId) {
      const updatedItems = roadmap.items.map((it) =>
        it.id === editingItemId
          ? {
              ...it,
              title: itemTitle.trim(),
              startDate: itemStartDate,
              endDate: itemEndDate,
              color: itemColor,
            }
          : it
      );
      persistRoadmap({ ...roadmap, items: updatedItems });
    } else {
      const newItem: RoadmapItem = {
        id: generateId("item"),
        title: itemTitle.trim(),
        startDate: itemStartDate,
        endDate: itemEndDate,
        color: itemColor,
        comments: [],
      };
      persistRoadmap({ ...roadmap, items: [...roadmap.items, newItem] });
    }
    setIsItemModalOpen(false);
  };

  const handleSelectBacklog = (bg: BacklogItem) => {
    setItemTitle(bg.title);
    if (bg.startDate) setItemStartDate(bg.startDate);
    if (bg.endDate) setItemEndDate(bg.endDate);
    if (bg.color) setItemColor(bg.color);
    setItemInputTab("direct");
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCommentText.trim() || !activeCommentItemId) return;

    const newComment: RoadmapComment = {
      id: generateId("c"),
      authorName: session?.user?.name || "익명 참여자",
      authorEmail: session?.user?.email || "guest@daonq.com",
      content: newCommentText.trim(),
      createdAt: new Date().toLocaleString("ko-KR", {
        month: "numeric",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    const updatedItems = roadmap.items.map((it) =>
      it.id === activeCommentItemId ? { ...it, comments: [...it.comments, newComment] } : it
    );
    persistRoadmap({ ...roadmap, items: updatedItems });
    setNewCommentText("");
  };

  const {
    roadmapMenuState,
    openContextMenu,
    closeContextMenu,
    roadmapContextMenuView,
  } = useRoadmapContextMenu({
    roadmap,
    onOpenProject: handleOpenProject,
    onCompleteProject: handleCompleteProject,
    onPersistRoadmap: persistRoadmap,
    onOpenComments: setActiveCommentItemId,
    onOpenEditItem: handleOpenEditItem,
    onDeleteItem: handleDeleteItem,
    onOpenCreateItem: handleOpenCreateItem,
    onOpenDateModal: () => setIsDateModalOpen(true),
  });

  const activeCommentItem = roadmap.items.find((it) => it.id === activeCommentItemId);

  if (!isMilestonesViewOpen) {
    return (
      <>
        <ProjectListView
          confirmedProjects={confirmedProjects}
          completedProjects={completedProjects}
          activeProject={activeProject}
          sharedRoadmapIds={sharedRoadmapIds}
          onSelectProject={handleOpenProject}
          onCompleteProject={handleCompleteProject}
          onRestoreProject={handleRestoreProject}
          onOpenContextMenu={openContextMenu}
        />
        <ContextMenu
          isOpen={Boolean(roadmapMenuState)}
          x={roadmapMenuState?.x ?? 0}
          y={roadmapMenuState?.y ?? 0}
          onClose={closeContextMenu}
          header={roadmapContextMenuView.header}
          sections={roadmapContextMenuView.sections}
        />
      </>
    );
  }

  return (
    <div className="w-full space-y-4 text-on-surface">
      <RoadmapHeader
        roadmap={roadmap}
        activeProject={activeProject}
        saveStatus={saveStatus}
        savedTimeStr={savedTimeStr}
        onBackToList={() => router.push("/projects")}
        onRestoreProject={handleRestoreProject}
        onCompleteProject={handleCompleteProject}
        onOpenDateModal={() => setIsDateModalOpen(true)}
        onOpenInviteModal={() => setIsInviteModalOpen(true)}
        onOpenCreateItem={handleOpenCreateItem}
      />

      {activeProject && <ProjectDetailCard activeProject={activeProject} roadmap={roadmap} />}

      {(confirmedProjects.length > 0 || activeProject) && (
        <GanttTimeline
          roadmap={roadmap}
          filteredItems={filteredRoadmapItems}
          itemSearchQuery={itemSearchQuery}
          onItemSearchChange={setItemSearchQuery}
          timelineDays={timelineDays}
          weeksGroup={weeksGroup}
          currentMonthStr={currentMonthStr}
          dayWidth={dayWidth}
          onDayWidthChange={setDayWidth}
          isDark={isDark}
          timelineScrollRef={ganttDrag.timelineScrollRef}
          resizingItemId={ganttDrag.resizingItemId}
          resizePreviewStartDate={ganttDrag.resizePreviewStartDate}
          resizePreviewEndDate={ganttDrag.resizePreviewEndDate}
          draggingItemId={ganttDrag.draggingItemId}
          dragPreviewStartDate={ganttDrag.dragPreviewStartDate}
          dragPreviewEndDate={ganttDrag.dragPreviewEndDate}
          isDraggingActive={ganttDrag.isDraggingActive}
          onBarMouseDown={ganttDrag.handleBarMouseDown}
          onResizeStart={ganttDrag.handleResizeStart}
          shouldSuppressClick={ganttDrag.shouldSuppressClick}
          onOpenComments={setActiveCommentItemId}
          onOpenEditItem={handleOpenEditItem}
          onOpenCreateItem={handleOpenCreateItem}
          onOpenContextMenu={openContextMenu}
        />
      )}

      {activeCommentItemId && activeCommentItem && (
        <CommentsDrawer
          item={activeCommentItem}
          newCommentText={newCommentText}
          onCommentTextChange={setNewCommentText}
          onSubmit={handleAddComment}
          onClose={() => setActiveCommentItemId(null)}
        />
      )}

      {isDateModalOpen && (
        <ProjectPeriodModal
          startDate={editStartDate}
          endDate={editEndDate}
          onStartDateChange={setEditStartDate}
          onEndDateChange={setEditEndDate}
          onSubmit={handleSaveProjectPeriod}
          onClose={() => setIsDateModalOpen(false)}
        />
      )}

      <CollaborationShareModal
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
        moduleType="roadmap"
        targetId={activeProject?.id || roadmap.id}
        targetTitle={activeProject?.title || roadmap.name}
        onChanged={refreshBacklogs}
      />

      {isItemModalOpen && (
        <RoadmapItemModal
          editingItemId={editingItemId}
          itemInputTab={itemInputTab}
          onTabChange={setItemInputTab}
          backlogList={backlogList}
          backlogModalSearch={backlogModalSearch}
          onBacklogSearchChange={setBacklogModalSearch}
          itemTitle={itemTitle}
          itemStartDate={itemStartDate}
          itemEndDate={itemEndDate}
          itemColor={itemColor}
          onTitleChange={setItemTitle}
          onStartDateChange={setItemStartDate}
          onEndDateChange={setItemEndDate}
          onColorChange={setItemColor}
          onSelectBacklog={handleSelectBacklog}
          onDelete={handleDeleteItem}
          onSubmit={handleSaveItemSubmit}
          onClose={() => setIsItemModalOpen(false)}
        />
      )}

      <ContextMenu
        isOpen={Boolean(roadmapMenuState)}
        x={roadmapMenuState?.x ?? 0}
        y={roadmapMenuState?.y ?? 0}
        onClose={closeContextMenu}
        header={roadmapContextMenuView.header}
        sections={roadmapContextMenuView.sections}
      />
    </div>
  );
}
