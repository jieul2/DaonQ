"use client";

import React, { useState, useMemo, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import type { BacklogItem } from "@/lib/roadmapTypes";
import { toast } from "@/lib/toast";
import { CollaborationShareModal } from "@/components/collaboration/CollaborationShareModal";
import { useContextMenu } from "@/lib/hooks/useContextMenu";
import { BacklogFormModal } from "./BacklogFormModal";
import { BacklogContextMenu, type BacklogContextTarget } from "./BacklogContextMenu";
import { BACKLOG_COLUMNS, generateBacklogId } from "./backlog/types";
import { useBacklogData } from "./backlog/useBacklogData";
import { useBacklogDragAndDrop } from "./backlog/useBacklogDragAndDrop";
import { promoteBacklogToRoadmap } from "./backlog/promoteBacklog";
import { BacklogHeader } from "./backlog/BacklogHeader";
import { BacklogFilterBar } from "./backlog/BacklogFilterBar";
import { BacklogBoard } from "./backlog/BacklogBoard";
import { PromoteBacklogModal } from "./backlog/modals/PromoteBacklogModal";
import { BacklogArchiveModal } from "./backlog/modals/BacklogArchiveModal";
import { CardShareModal } from "./backlog/modals/CardShareModal";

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

  // 워크스페이스 및 카드 단위 공유 모달 상태
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [sharingCardId, setSharingCardId] = useState<string | null>(null);
  const [cardShareEmailInput, setCardShareEmailInput] = useState("");

  // 필터 및 검색 상태
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  // 생성/수정 모달 및 폼 상태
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
  const [promoteStartDate, setPromoteStartDate] = useState("2026-10-19");
  const [promoteEndDate, setPromoteEndDate] = useState("2026-10-23");
  const [promoteColor, setPromoteColor] = useState("#0284c7");

  // 카드 펼침 및 완료 보관함 모달 상태
  const [expandedCardIds, setExpandedCardIds] = useState<Set<string>>(new Set());
  const [isArchiveModalOpen, setIsArchiveModalOpen] = useState(false);

  const toggleCardExpand = useCallback((id: string) => {
    setExpandedCardIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleOpenPromoteModal = useCallback((item: BacklogItem) => {
    setPromotingItem(item);
    setPromoteStartDate(new Date().toISOString().slice(0, 10));
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + 7);
    setPromoteEndDate(endDate.toISOString().slice(0, 10));
    setPromoteColor("#0284c7");
  }, []);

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
    const q = searchQuery.toLowerCase();
    return backlogs.filter((b) => {
      const matchSearch =
        b.title.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q) ||
        b.tags.some((t) => t.toLowerCase().includes(q));
      const matchTag = selectedTag ? b.tags.includes(selectedTag) : true;
      return matchSearch && matchTag;
    });
  }, [backlogs, searchQuery, selectedTag]);

  const kanbanBacklogs = useMemo(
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
    setFormStatus(targetStatus);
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
        createdAt: new Date().toISOString().slice(0, 10),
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
      startDate: promoteStartDate,
      endDate: promoteEndDate,
      color: promoteColor,
      backlogs,
      userEmail,
      userName,
      persistBacklogs,
      onDone: () => setPromotingItem(null),
      onNavigate: (projectId) => router.push(`/projects?id=${projectId}`),
    });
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
    <div className="w-full space-y-6 text-on-surface">
      <BacklogHeader
        totalCount={backlogs.length}
        saveStatus={saveStatus}
        savedTimeStr={savedTimeStr}
        myCollabRole={myCollabRole}
        workspaces={workspaces}
        activeWorkspaceOwner={activeWorkspaceOwner}
        onSelectWorkspace={setSelectedWorkspaceOwner}
        onOpenShareModal={() => setIsShareModalOpen(true)}
        onOpenCreateModal={() => handleOpenCreateModal("idea")}
      />

      <BacklogFilterBar
        allTags={allTags}
        selectedTag={selectedTag}
        onSelectTag={setSelectedTag}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        completedCount={completedBacklogs.length}
        totalCount={backlogs.length}
        onOpenArchive={() => setIsArchiveModalOpen(true)}
        onOpenCreateModal={() => handleOpenCreateModal("idea")}
      />

      <BacklogBoard
        columns={BACKLOG_COLUMNS}
        kanbanBacklogs={kanbanBacklogs}
        draggingItemId={dnd.draggingItemId}
        draggingItem={dnd.draggingItem}
        dragOverCol={dnd.dragOverCol}
        dragOverTargetIndex={dnd.dragOverTargetIndex}
        expandedCardIds={expandedCardIds}
        onColDragOver={dnd.handleColDragOver}
        onCardDragOver={dnd.handleCardDragOver}
        onDragStart={dnd.handleDragStart}
        onDragEnd={dnd.handleDragEnd}
        onDrop={dnd.handleDrop}
        onToggleExpand={toggleCardExpand}
        onOpenCreateModal={handleOpenCreateModal}
        onShareClick={openCardShareModal}
        onEditClick={handleOpenEditModal}
        onDeleteClick={handleDeleteBacklog}
        onPromoteClick={handleOpenPromoteModal}
        onCompleteClick={handleCompleteBacklog}
        onOpenContextMenu={openContextMenu}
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
        onChangeStatus={(cardId, status, label) => {
          const updated = backlogs.map((b) => (b.id === cardId ? { ...b, status } : b));
          persistBacklogs(updated);
          toast.success(`상태를 '${label}'(으)로 변경했습니다.`);
        }}
        onChangePriority={(cardId, priority, label) => {
          const updated = backlogs.map((b) => (b.id === cardId ? { ...b, priority } : b));
          persistBacklogs(updated);
          toast.success(`우선순위를 '${label}'(으)로 변경했습니다.`);
        }}
        onEdit={handleOpenEditModal}
        onShare={(item) => openCardShareModal(item.id)}
        onPromote={handleOpenPromoteModal}
        onOpenRoadmap={(cardId) => router.push(`/projects?id=${cardId}`)}
        onDuplicate={(item) => {
          const cloned: BacklogItem = {
            ...item,
            id: generateBacklogId("backlog"),
            title: `${item.title} (복사본)`,
            status: item.status === "promoted" ? "approved" : item.status,
            sharedWithEmails: [],
            isCardShared: false,
            createdAt: new Date().toISOString().slice(0, 10),
          };
          persistBacklogs([cloned, ...backlogs], true);
          toast.success("백로그 카드를 복제했습니다.");
        }}
        onDelete={handleDeleteBacklog}
        onCreateInColumn={handleOpenCreateModal}
      />
    </div>
  );
}
