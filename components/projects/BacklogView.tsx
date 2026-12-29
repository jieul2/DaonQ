"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import type { BacklogItem } from "@/lib/roadmapTypes";
import { toast } from "@/lib/toast";
import { getDaonqStorage } from "@/lib/storage";
import { CollaborationShareModal } from "@/components/collaboration/CollaborationShareModal";
import { useContextMenu } from "@/lib/hooks/useContextMenu";
import { BacklogFormModal } from "./BacklogFormModal";
import { BacklogContextMenu, type BacklogContextTarget } from "./BacklogContextMenu";
import {
  BACKLOG_COLUMNS,
  PROMOTE_COLORS,
  generateBacklogId,
  type BacklogViewMode,
} from "./backlog/types";
import { useBacklogData } from "./backlog/useBacklogData";
import { useBacklogDragAndDrop } from "./backlog/useBacklogDragAndDrop";
import { promoteBacklogToRoadmap } from "./backlog/promoteBacklog";
import { BacklogHeader } from "./backlog/BacklogHeader";
import { BacklogFilterBar } from "./backlog/BacklogFilterBar";
import { BacklogBoard } from "./backlog/BacklogBoard";
import { BacklogListView } from "./backlog/BacklogListView";
import { PromoteBacklogModal } from "./backlog/modals/PromoteBacklogModal";
import { BacklogDetailModal } from "./backlog/modals/BacklogDetailModal";
import { BacklogArchiveModal } from "./backlog/modals/BacklogArchiveModal";
import { CardShareModal } from "./backlog/modals/CardShareModal";

function getTodayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function addDaysStr(base: string, days: number): string {
  const [y, m, d] = base.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(
    dt.getDate()
  ).padStart(2, "0")}`;
}

export function BacklogView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramWorkspace = searchParams.get("workspace");
  const { data: session } = useSession();
  const userEmail = session?.user?.email || "";
  const userName = session?.user?.name || (userEmail ? userEmail.split("@")[0] : "회원");

  const {
    backlogs,
    workspaces,
    setSelectedWorkspaceOwner,
    activeWorkspaceOwner,
    activeWorkspaceInfo,
    myCollabRole,
    saveStatus,
    savedTimeStr,
    isCardShareBusy,
    loadData,
    persistBacklogs,
    handleCompleteBacklog,
    handleRestoreBacklog,
    handleDeleteBacklog,
    handleCardShareAction,
  } = useBacklogData({ userEmail, paramWorkspace });

  // 보기 모드 (리스트 / 칸반) — localStorage 기억
  const [viewMode, setViewMode] = useState<BacklogViewMode>("list");
  useEffect(() => {
    const t = setTimeout(() => {
      const saved = getDaonqStorage("daonq_backlog_view_mode");
      if (saved === "list" || saved === "kanban") setViewMode(saved);
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const handleChangeViewMode = (mode: BacklogViewMode) => {
    setViewMode(mode);
    if (typeof window !== "undefined") {
      localStorage.setItem("daonq_backlog_view_mode", mode);
    }
  };

  // 모달 상태
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [sharingCardId, setSharingCardId] = useState<string | null>(null);
  const [cardShareEmailInput, setCardShareEmailInput] = useState("");
  const [viewingItem, setViewingItem] = useState<BacklogItem | null>(null);
  const [isArchiveModalOpen, setIsArchiveModalOpen] = useState(false);

  // 필터 상태
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [selectedPriority, setSelectedPriority] = useState<BacklogItem["priority"] | "all">("all");

  // 생성/수정 모달 상태
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<BacklogItem | null>(null);
  const [formTitle, setFormTitle] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formStatus, setFormStatus] = useState<BacklogItem["status"]>("idea");
  const [formPriority, setFormPriority] = useState<BacklogItem["priority"]>("medium");
  const [formTagsStr, setFormTagsStr] = useState("");
  const [formAssignee, setFormAssignee] = useState("");

  // 프로젝트 전환 모달 상태
  const [promotingItem, setPromotingItem] = useState<BacklogItem | null>(null);
  const [promoteItemTitle, setPromoteItemTitle] = useState("");
  const [promoteStartDate, setPromoteStartDate] = useState(() => getTodayStr());
  const [promoteEndDate, setPromoteEndDate] = useState(() => addDaysStr(getTodayStr(), 7));
  const [promoteColor, setPromoteColor] = useState<string>(PROMOTE_COLORS[0]);

  const handleOpenPromoteModal = (item: BacklogItem) => {
    const today = getTodayStr();
    setPromotingItem(item);
    setPromoteItemTitle(item.title);
    setPromoteStartDate(item.startDate || today);
    setPromoteEndDate(item.endDate || addDaysStr(item.startDate || today, 7));
    setPromoteColor(item.color || PROMOTE_COLORS[0]);
  };

  const dnd = useBacklogDragAndDrop({
    backlogs,
    onPersist: persistBacklogs,
    onRequestPromote: handleOpenPromoteModal,
  });

  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    backlogs.forEach((b) => b.tags.forEach((t) => tagSet.add(t)));
    return Array.from(tagSet);
  }, [backlogs]);

  const filteredBacklogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return backlogs.filter((b) => {
      const matchSearch =
        !q ||
        b.title.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q) ||
        b.tags.some((t) => t.toLowerCase().includes(q)) ||
        (b.assignee && b.assignee.toLowerCase().includes(q));
      const matchTag = selectedTag ? b.tags.includes(selectedTag) : true;
      const matchPriority = selectedPriority === "all" ? true : b.priority === selectedPriority;
      return matchSearch && matchTag && matchPriority;
    });
  }, [backlogs, searchQuery, selectedTag, selectedPriority]);

  const activeBacklogs = useMemo(
    () => filteredBacklogs.filter((b) => b.status !== "completed"),
    [filteredBacklogs]
  );

  const completedBacklogs = useMemo(
    () => filteredBacklogs.filter((b) => b.status === "completed"),
    [filteredBacklogs]
  );

  const sharingTargetCard = useMemo(
    () =>
      sharingCardId
        ? backlogs.find((b) => b.id === sharingCardId || b._id === sharingCardId) || null
        : null,
    [backlogs, sharingCardId]
  );

  const handleOpenCreateModal = (targetStatus: BacklogItem["status"] = "idea") => {
    setEditingItem(null);
    setFormTitle("");
    setFormDescription("");
    setFormStatus(targetStatus === "promoted" ? "approved" : targetStatus);
    setFormPriority("medium");
    setFormTagsStr("");
    setFormAssignee(session?.user?.name || "");
    setIsCreateModalOpen(true);
  };

  const handleOpenEditModal = (item: BacklogItem) => {
    setEditingItem(item);
    setFormTitle(item.title);
    setFormDescription(item.description);
    setFormStatus(item.status);
    setFormPriority(item.priority);
    setFormTagsStr(item.tags.join(", "));
    setFormAssignee(item.assignee || "");
    setIsCreateModalOpen(true);
  };

  const handleSaveBacklogSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    const parsedTags = formTagsStr
      .split(",")
      .map((t) => t.trim().replace(/^#/, ""))
      .filter(Boolean);

    if (editingItem) {
      const updated = backlogs.map((b) =>
        b.id === editingItem.id
          ? {
              ...b,
              title: formTitle.trim(),
              description: formDescription.trim(),
              status: formStatus,
              priority: formPriority,
              tags: parsedTags,
              assignee: formAssignee.trim() || undefined,
            }
          : b
      );
      persistBacklogs(updated, true);
    } else {
      const newItem: BacklogItem = {
        id: generateBacklogId("backlog"),
        title: formTitle.trim(),
        description: formDescription.trim(),
        status: formStatus,
        priority: formPriority,
        isPublic: false,
        authorEmail: activeWorkspaceOwner || userEmail,
        sharedWithEmails: [],
        tags: parsedTags,
        createdAt: getTodayStr(),
        assignee: formAssignee.trim() || undefined,
      };
      persistBacklogs([newItem, ...backlogs], true);
    }
    setIsCreateModalOpen(false);
  };

  const handleConfirmPromote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promotingItem) return;
    await promoteBacklogToRoadmap({
      promotingItem,
      itemTitle: promoteItemTitle,
      startDate: promoteStartDate,
      endDate: promoteEndDate,
      color: promoteColor,
      backlogs,
      userEmail,
      userName,
      persistBacklogs,
      onDone: () => setPromotingItem(null),
      onNavigate: (projectId) => router.push(`/projects?id=${encodeURIComponent(projectId)}`),
    });
  };

  const handleQuickStatusChange = (cardId: string, status: BacklogItem["status"]) => {
    const label = BACKLOG_COLUMNS.find((c) => c.id === status)?.label || status;
    const updated = backlogs.map((b) => (b.id === cardId ? { ...b, status } : b));
    persistBacklogs(updated, true);
    toast.success(`상태를 '${label}'(으)로 변경했습니다.`);
  };

  const {
    menuState: backlogMenuState,
    openContextMenu,
    closeContextMenu,
  } = useContextMenu<BacklogContextTarget>();

  const openCardShareModal = (id: string) => {
    setSharingCardId(id);
    setCardShareEmailInput("");
  };

  return (
    <div className="w-full space-y-4 pb-12 text-on-surface">
      <BacklogHeader
        activeCount={activeBacklogs.length}
        completedCount={completedBacklogs.length}
        viewMode={viewMode}
        onChangeViewMode={handleChangeViewMode}
        saveStatus={saveStatus}
        savedTimeStr={savedTimeStr}
        myCollabRole={myCollabRole}
        workspaces={workspaces}
        activeWorkspaceOwner={activeWorkspaceOwner}
        onSelectWorkspace={setSelectedWorkspaceOwner}
        onOpenArchive={() => setIsArchiveModalOpen(true)}
        onOpenShareModal={() => setIsShareModalOpen(true)}
        onOpenCreateModal={() => handleOpenCreateModal("idea")}
      />

      <BacklogFilterBar
        allTags={allTags}
        selectedTag={selectedTag}
        onSelectTag={setSelectedTag}
        selectedPriority={selectedPriority}
        onSelectPriority={setSelectedPriority}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      {viewMode === "list" ? (
        <BacklogListView
          items={activeBacklogs}
          onViewClick={setViewingItem}
          onChangeStatus={handleQuickStatusChange}
          onShareClick={openCardShareModal}
          onEditClick={handleOpenEditModal}
          onDeleteClick={handleDeleteBacklog}
          onPromoteClick={handleOpenPromoteModal}
          onCompleteClick={handleCompleteBacklog}
          onOpenContextMenu={openContextMenu}
        />
      ) : (
        <BacklogBoard
          columns={BACKLOG_COLUMNS}
          kanbanBacklogs={activeBacklogs}
          draggingItemId={dnd.draggingItemId}
          draggingItem={dnd.draggingItem}
          dragOverCol={dnd.dragOverCol}
          dragOverTargetIndex={dnd.dragOverTargetIndex}
          onColDragOver={dnd.handleColDragOver}
          onCardDragOver={dnd.handleCardDragOver}
          onDragStart={dnd.handleDragStart}
          onDragEnd={dnd.handleDragEnd}
          onDrop={dnd.handleDrop}
          onOpenCreateModal={handleOpenCreateModal}
          onViewClick={setViewingItem}
          onShareClick={openCardShareModal}
          onEditClick={handleOpenEditModal}
          onDeleteClick={handleDeleteBacklog}
          onPromoteClick={handleOpenPromoteModal}
          onCompleteClick={handleCompleteBacklog}
          onOpenContextMenu={openContextMenu}
        />
      )}

      <BacklogDetailModal
        item={viewingItem ? backlogs.find((b) => b.id === viewingItem.id) || viewingItem : null}
        onClose={() => setViewingItem(null)}
        onEdit={handleOpenEditModal}
        onShare={openCardShareModal}
        onPromote={handleOpenPromoteModal}
        onComplete={handleCompleteBacklog}
        onDelete={handleDeleteBacklog}
      />

      <BacklogFormModal
        isOpen={isCreateModalOpen}
        isEditing={Boolean(editingItem)}
        title={formTitle}
        setTitle={setFormTitle}
        description={formDescription}
        setDescription={setFormDescription}
        status={formStatus}
        setStatus={setFormStatus}
        priority={formPriority}
        setPriority={setFormPriority}
        tagsStr={formTagsStr}
        setTagsStr={setFormTagsStr}
        assignee={formAssignee}
        setAssignee={setFormAssignee}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleSaveBacklogSubmit}
      />

      <PromoteBacklogModal
        item={promotingItem}
        itemTitle={promoteItemTitle}
        setItemTitle={setPromoteItemTitle}
        startDate={promoteStartDate}
        setStartDate={setPromoteStartDate}
        endDate={promoteEndDate}
        setEndDate={setPromoteEndDate}
        color={promoteColor}
        setColor={setPromoteColor}
        onClose={() => setPromotingItem(null)}
        onSubmit={handleConfirmPromote}
      />

      <BacklogArchiveModal
        isOpen={isArchiveModalOpen}
        items={completedBacklogs}
        onClose={() => setIsArchiveModalOpen(false)}
        onRestore={handleRestoreBacklog}
        onDelete={handleDeleteBacklog}
      />

      <CollaborationShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        moduleType="backlog"
        targetId={activeWorkspaceOwner || userEmail}
        targetTitle={activeWorkspaceInfo?.targetTitle || `${userName}님의 기능 백로그`}
        onChanged={loadData}
      />

      <CardShareModal
        targetCard={sharingTargetCard}
        emailInput={cardShareEmailInput}
        setEmailInput={setCardShareEmailInput}
        isBusy={isCardShareBusy}
        onClose={() => setSharingCardId(null)}
        onAddEmail={(card, email) =>
          handleCardShareAction(card, "addEmail", email, () => setCardShareEmailInput(""))
        }
        onRemoveEmail={(card, email) => handleCardShareAction(card, "removeEmail", email)}
      />

      <BacklogContextMenu
        menuState={backlogMenuState}
        columns={BACKLOG_COLUMNS}
        onClose={closeContextMenu}
        onChangeStatus={(cardId, status) => handleQuickStatusChange(cardId, status)}
        onChangePriority={(cardId, priority, label) => {
          const updated = backlogs.map((b) => (b.id === cardId ? { ...b, priority } : b));
          persistBacklogs(updated, true);
          toast.success(`우선순위를 '${label}'(으)로 변경했습니다.`);
        }}
        onEdit={handleOpenEditModal}
        onShare={(item) => openCardShareModal(item.id)}
        onPromote={handleOpenPromoteModal}
        onOpenRoadmap={(cardId) => router.push(`/projects?id=${encodeURIComponent(cardId)}`)}
        onDuplicate={(item) => {
          const cloned: BacklogItem = {
            ...item,
            id: generateBacklogId("backlog"),
            title: `${item.title} (복사본)`,
            status: item.status === "promoted" ? "approved" : item.status,
            sharedWithEmails: [],
            isCardShared: false,
            createdAt: getTodayStr(),
          };
          persistBacklogs([cloned, ...backlogs], true);
          toast.success("백로그 항목을 복제했습니다.");
        }}
        onDelete={handleDeleteBacklog}
        onCreateInColumn={handleOpenCreateModal}
      />
    </div>
  );
}
