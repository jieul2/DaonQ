"use client";

import React, { useState, useMemo, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useTheme } from "next-themes";
import { ArrowLeft, CalendarRange, List, Search, X } from "lucide-react";
import { RoadmapItem, RoadmapComment, BacklogItem } from "@/lib/roadmapTypes";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import { CollaborationShareModal } from "@/components/collaboration/CollaborationShareModal";
import { ContextMenu } from "@/components/common/ContextMenu";
import { DEFAULT_BAR_COLOR, RoadmapViewMode } from "./roadmap/types";
import {
  addDays,
  buildTimelineDays,
  buildWeeksGroup,
  computeEffectiveRange,
  formatLocalDate,
  generateId,
  getDefaultProjectPeriod,
  getMonthLabel,
} from "./roadmap/timelineUtils";
import { useRoadmapData } from "./roadmap/useRoadmapData";
import { useGanttDragAndResize } from "./roadmap/useGanttDragAndResize";
import { useRoadmapContextMenu } from "./roadmap/useRoadmapContextMenu";
import { ProjectListView } from "./roadmap/ProjectListView";
import { RoadmapHeader } from "./roadmap/RoadmapHeader";
import { GanttTimeline } from "./roadmap/GanttTimeline";
import { MilestoneListView } from "./roadmap/MilestoneListView";
import { CommentsDrawer } from "./roadmap/modals/CommentsDrawer";
import { ProjectPeriodModal } from "./roadmap/modals/ProjectPeriodModal";
import { ProjectCreateModal } from "./roadmap/modals/ProjectCreateModal";
import { RoadmapItemModal } from "./roadmap/modals/RoadmapItemModal";

export function RoadmapView() {
  const { data: session } = useSession();
  const userEmail = session?.user?.email || "";
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryId = searchParams.get("id");

  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  // 모달 · 드로어 상태
  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState(false);
  const [isDateModalOpen, setIsDateModalOpen] = useState(false);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [activeCommentItemId, setActiveCommentItemId] = useState<string | null>(null);

  // 보기 및 검색 상태
  const [viewMode, setViewMode] = useState<RoadmapViewMode>("gantt");
  const [showMemo, setShowMemo] = useState(false);
  const [itemSearchQuery, setItemSearchQuery] = useState("");
  const [backlogModalSearch, setBacklogModalSearch] = useState("");
  const [itemInputTab, setItemInputTab] = useState<"direct" | "backlog">("direct");
  const [dayWidth, setDayWidth] = useState(44);

  // 폼 상태
  const [editStartDate, setEditStartDate] = useState(() => getDefaultProjectPeriod().startDate);
  const [editEndDate, setEditEndDate] = useState(() => getDefaultProjectPeriod().endDate);
  const [itemTitle, setItemTitle] = useState("");
  const [itemStartDate, setItemStartDate] = useState(() => getDefaultProjectPeriod().startDate);
  const [itemEndDate, setItemEndDate] = useState(() => addDays(getDefaultProjectPeriod().startDate, 4));
  const [itemAssignee, setItemAssignee] = useState("");
  const [itemColor, setItemColor] = useState<string>(DEFAULT_BAR_COLOR);
  const [newCommentText, setNewCommentText] = useState("");

  const syncEditDates = (start: string, end: string) => {
    setEditStartDate(start);
    setEditEndDate(end);
  };

  const {
    roadmap,
    isLoadingList,
    isLoadingRoadmap,
    myCollabRole,
    backlogList,
    roadmapMetaMap,
    sharedRoadmapIds,
    confirmedProjects,
    completedProjects,
    activeProject,
    saveStatus,
    savedTimeStr,
    refreshBacklogs,
    persistRoadmap,
    updateProjectMeta,
    handleCompleteProject,
    handleRestoreProject,
    handleCreateProject,
  } = useRoadmapData({
    userEmail,
    selectedProjectId: queryId,
    onSyncEditDates: syncEditDates,
  });

  const readOnly = myCollabRole === "viewer";

  // 타임라인 표시 범위: 프로젝트 기간과 등록된 모든 일정 항목의 합집합 (막대 잘림 방지)
  const effectiveRange = useMemo(() => {
    const defaults = getDefaultProjectPeriod();
    if (!roadmap) return { rangeStart: defaults.startDate, rangeEnd: defaults.endDate };
    return computeEffectiveRange(roadmap.startDate, roadmap.endDate, roadmap.items);
  }, [roadmap]);

  const timelineDays = useMemo(
    () => buildTimelineDays(effectiveRange.rangeStart, effectiveRange.rangeEnd),
    [effectiveRange.rangeStart, effectiveRange.rangeEnd]
  );

  const currentMonthStr = useMemo(() => getMonthLabel(timelineDays), [timelineDays]);
  const weeksGroup = useMemo(() => buildWeeksGroup(timelineDays), [timelineDays]);

  const filteredRoadmapItems = useMemo(() => {
    if (!roadmap) return [];
    const q = itemSearchQuery.toLowerCase().trim();
    if (!q) return roadmap.items;
    return roadmap.items.filter(
      (it) =>
        it.title.toLowerCase().includes(q) ||
        (it.assignee && it.assignee.toLowerCase().includes(q))
    );
  }, [roadmap, itemSearchQuery]);

  const ganttDrag = useGanttDragAndResize({
    roadmap,
    timelineDays,
    dayWidth,
    readOnly,
    persistRoadmap,
  });

  const handleOpenProject = useCallback(
    (projectId: string) => {
      setItemSearchQuery("");
      setShowMemo(false);
      router.push(`/projects?id=${encodeURIComponent(projectId)}`);
    },
    [router]
  );

  const handleBackToList = useCallback(() => {
    setItemSearchQuery("");
    setShowMemo(false);
    setActiveCommentItemId(null);
    router.push("/projects");
  }, [router]);

  const handleScrollToToday = () => {
    const el = ganttDrag.timelineScrollRef.current;
    if (!el) return;
    const todayIdx = timelineDays.findIndex((d) => d.isToday);
    if (todayIdx === -1) {
      toast.info("현재 표시 중인 기간에 오늘 날짜가 없습니다.");
      return;
    }
    const targetLeft = Math.max(0, todayIdx * dayWidth - el.clientWidth / 3);
    el.scrollTo({ left: targetLeft, behavior: "smooth" });
  };

  const handleOpenCreateItem = () => {
    if (readOnly || !roadmap) return;
    refreshBacklogs();
    const todayStr = formatLocalDate(new Date());
    const startDefault =
      todayStr >= roadmap.startDate && todayStr <= roadmap.endDate
        ? todayStr
        : roadmap.startDate;
    const endDefaultCandidate = addDays(startDefault, 4);
    const endDefault =
      endDefaultCandidate <= roadmap.endDate ? endDefaultCandidate : roadmap.endDate;

    setEditingItemId(null);
    setItemTitle("");
    setItemStartDate(startDefault);
    setItemEndDate(endDefault >= startDefault ? endDefault : startDefault);
    setItemAssignee("");
    setItemColor(DEFAULT_BAR_COLOR);
    setItemInputTab("direct");
    setBacklogModalSearch("");
    setIsItemModalOpen(true);
  };

  const handleOpenEditItem = (item: RoadmapItem) => {
    if (readOnly) return;
    setEditingItemId(item.id);
    setItemTitle(item.title);
    setItemStartDate(item.startDate);
    setItemEndDate(item.endDate);
    setItemAssignee(item.assignee || "");
    setItemColor(item.color || DEFAULT_BAR_COLOR);
    setIsItemModalOpen(true);
  };

  const handleDeleteItem = useCallback(
    async (itemId: string) => {
      if (!roadmap || readOnly) return;
      const ok = await alertModal.confirm("이 일정 항목을 삭제하시겠습니까?", "일정 삭제");
      if (!ok) return;
      const updatedItems = roadmap.items.filter((it) => it.id !== itemId);
      persistRoadmap({ ...roadmap, items: updatedItems });
      toast.success("일정 항목을 삭제했습니다.");
    },
    [roadmap, readOnly, persistRoadmap]
  );

  const handleSaveProjectPeriod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roadmap || !activeProject) return;
    await persistRoadmap({ ...roadmap, startDate: editStartDate, endDate: editEndDate });
    await updateProjectMeta(activeProject, { startDate: editStartDate, endDate: editEndDate });
    setIsDateModalOpen(false);
    toast.success("프로젝트 기간을 수정했습니다.");
  };

  const handleSaveItemSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roadmap || !itemTitle.trim()) return;

    const cleanTitle = itemTitle.trim();
    const cleanAssignee = itemAssignee.trim() || undefined;

    if (editingItemId) {
      const updatedItems = roadmap.items.map((it) =>
        it.id === editingItemId
          ? {
              ...it,
              title: cleanTitle,
              startDate: itemStartDate,
              endDate: itemEndDate,
              assignee: cleanAssignee,
              color: itemColor,
            }
          : it
      );
      persistRoadmap({ ...roadmap, items: updatedItems });
    } else {
      const newItem: RoadmapItem = {
        id: generateId("item"),
        title: cleanTitle,
        startDate: itemStartDate,
        endDate: itemEndDate,
        assignee: cleanAssignee,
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
    if (bg.assignee) setItemAssignee(bg.assignee);
    if (bg.color) setItemColor(bg.color);
    setItemInputTab("direct");
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roadmap || !newCommentText.trim() || !activeCommentItemId) return;

    const newComment: RoadmapComment = {
      id: generateId("c"),
      authorName: session?.user?.name || "참여자",
      authorEmail: session?.user?.email || "",
      content: newCommentText.trim(),
      createdAt: new Date().toLocaleString("ko-KR", {
        month: "numeric",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    const updatedItems = roadmap.items.map((it) =>
      it.id === activeCommentItemId
        ? { ...it, comments: [...(it.comments || []), newComment] }
        : it
    );
    persistRoadmap({ ...roadmap, items: updatedItems });
    setNewCommentText("");
  };

  const handleCreateAndOpenProject = async (input: {
    title: string;
    description: string;
    startDate: string;
    endDate: string;
    color: string;
  }) => {
    const created = await handleCreateProject(input);
    if (created) {
      handleOpenProject(created.id);
    }
  };

  const { roadmapMenuState, openContextMenu, closeContextMenu, roadmapContextMenuView } =
    useRoadmapContextMenu({
      roadmap,
      readOnly,
      onOpenProject: handleOpenProject,
      onCompleteProject: handleCompleteProject,
      onRestoreProject: handleRestoreProject,
      onPersistRoadmap: persistRoadmap,
      onOpenComments: setActiveCommentItemId,
      onOpenEditItem: handleOpenEditItem,
      onDeleteItem: handleDeleteItem,
      onOpenCreateItem: handleOpenCreateItem,
      onOpenDateModal: () => setIsDateModalOpen(true),
    });

  // 1. 목록 뷰 (!queryId)
  if (!queryId) {
    return (
      <>
        <ProjectListView
          confirmedProjects={confirmedProjects}
          completedProjects={completedProjects}
          roadmapMetaMap={roadmapMetaMap}
          sharedRoadmapIds={sharedRoadmapIds}
          isLoading={isLoadingList}
          onSelectProject={handleOpenProject}
          onOpenCreateModal={() => setIsCreateProjectOpen(true)}
          onCompleteProject={handleCompleteProject}
          onRestoreProject={handleRestoreProject}
          onOpenContextMenu={openContextMenu}
        />
        {isCreateProjectOpen && (
          <ProjectCreateModal
            onClose={() => setIsCreateProjectOpen(false)}
            onCreate={handleCreateAndOpenProject}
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
      </>
    );
  }

  // 2. 상세 로딩 중
  if (isLoadingList && !activeProject) {
    return (
      <div className="w-full space-y-4">
        <div className="h-10 w-64 rounded-md bg-surface-container-low animate-pulse" />
        <div className="h-80 w-full rounded-lg border border-outline-variant bg-surface-container-lowest animate-pulse" />
      </div>
    );
  }

  // 3. 잘못된 projectId 또는 삭제된 프로젝트 (다른 프로젝트 fallback 절대 금지)
  if (!activeProject) {
    return (
      <div className="w-full py-20 px-6 rounded-lg border border-dashed border-outline-variant bg-surface-container-lowest text-center space-y-3">
        <p className="text-sm font-medium text-on-surface">
          선택한 프로젝트를 찾을 수 없습니다.
        </p>
        <p className="text-xs text-on-surface-variant">
          삭제되었거나 접근 권한이 없는 프로젝트일 수 있습니다.
        </p>
        <button
          type="button"
          onClick={handleBackToList}
          className="ui-button inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface cursor-pointer"
        >
          <ArrowLeft size={14} />
          <span>프로젝트 목록으로</span>
        </button>
      </div>
    );
  }

  const activeCommentItem = roadmap?.items.find((it) => it.id === activeCommentItemId) || null;
  const hasTodayInRange = timelineDays.some((d) => d.isToday);

  return (
    <div className="w-full space-y-4 pb-12 text-on-surface">
      {roadmap && (
        <RoadmapHeader
          roadmap={roadmap}
          activeProject={activeProject}
          readOnly={readOnly}
          isShared={sharedRoadmapIds.has(activeProject.id)}
          saveStatus={saveStatus}
          savedTimeStr={savedTimeStr}
          showMemo={showMemo}
          onToggleMemo={() => setShowMemo((v) => !v)}
          onBackToList={handleBackToList}
          onRestoreProject={handleRestoreProject}
          onCompleteProject={handleCompleteProject}
          onOpenDateModal={() => {
            setEditStartDate(roadmap.startDate);
            setEditEndDate(roadmap.endDate);
            setIsDateModalOpen(true);
          }}
          onOpenInviteModal={() => setIsInviteModalOpen(true)}
          onOpenCreateItem={handleOpenCreateItem}
        />
      )}

      {showMemo && activeProject.description && (
        <div className="rounded-lg border border-outline-variant bg-surface-container-low px-4 py-3 text-xs sm:text-sm text-on-surface whitespace-pre-wrap leading-relaxed">
          {activeProject.description}
        </div>
      )}

      {/* 타임라인 / 리스트 전환 툴바 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="inline-flex items-center rounded-md border border-outline-variant bg-surface-container-lowest p-0.5 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode("gantt")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                viewMode === "gantt"
                  ? "bg-primary/10 text-primary"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <CalendarRange size={13} />
              <span>간트</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                viewMode === "list"
                  ? "bg-primary/10 text-primary"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <List size={13} />
              <span>리스트</span>
            </button>
          </div>

          <span className="text-xs font-medium text-on-surface-variant tabular-nums truncate">
            {currentMonthStr}
          </span>

          {viewMode === "gantt" && hasTodayInRange && (
            <button
              type="button"
              onClick={handleScrollToToday}
              className="px-2 py-1 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-xs text-on-surface-variant hover:text-on-surface cursor-pointer shrink-0"
            >
              오늘
            </button>
          )}
        </div>

        <div className="relative w-full sm:w-56 shrink-0">
          <Search
            size={13}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
          />
          <input
            type="text"
            value={itemSearchQuery}
            onChange={(e) => setItemSearchQuery(e.target.value)}
            placeholder="일정·담당자 검색"
            aria-label="일정 항목 검색"
            className="w-full pl-8 pr-7 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
          />
          {itemSearchQuery && (
            <button
              type="button"
              onClick={() => setItemSearchQuery("")}
              aria-label="검색어 지우기"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface cursor-pointer"
            >
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      {/* 본문 */}
      {isLoadingRoadmap || !roadmap ? (
        <div className="h-72 rounded-lg border border-outline-variant bg-surface-container-lowest flex items-center justify-center text-xs text-on-surface-variant">
          로드맵을 불러오는 중...
        </div>
      ) : viewMode === "gantt" ? (
        <GanttTimeline
          roadmap={roadmap}
          filteredItems={filteredRoadmapItems}
          itemSearchQuery={itemSearchQuery}
          onItemSearchChange={setItemSearchQuery}
          timelineDays={timelineDays}
          weeksGroup={weeksGroup}
          dayWidth={dayWidth}
          onDayWidthChange={setDayWidth}
          isDark={isDark}
          readOnly={readOnly}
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
      ) : (
        <MilestoneListView
          items={filteredRoadmapItems}
          totalCount={roadmap.items.length}
          searchQuery={itemSearchQuery}
          readOnly={readOnly}
          onResetSearch={() => setItemSearchQuery("")}
          onOpenComments={setActiveCommentItemId}
          onOpenEditItem={handleOpenEditItem}
          onDeleteItem={handleDeleteItem}
          onOpenCreateItem={handleOpenCreateItem}
          onOpenContextMenu={openContextMenu}
        />
      )}

      {activeCommentItem && (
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
        targetId={activeProject.id}
        targetTitle={activeProject.title}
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
          itemAssignee={itemAssignee}
          itemColor={itemColor}
          onTitleChange={setItemTitle}
          onStartDateChange={setItemStartDate}
          onEndDateChange={setItemEndDate}
          onAssigneeChange={setItemAssignee}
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
