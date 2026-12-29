"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Users, Plus, KeyRound, Search, Share2, Clock } from "lucide-react";
import { toast } from "@/lib/toast";
import { PageHeader } from "@/components/common/PageHeader";
import { Pagination } from "@/components/common/Pagination";
import { ApplyJoinModal, CreateGroupModal, JoinByCodeModal } from "./modals/GroupListModals";

interface GroupSummary {
  _id: string;
  name: string;
  description: string;
  category: string;
  ownerEmail: string;
  ownerName: string;
  inviteCode?: string;
  memberCount?: number;
  sharedCount?: number;
  pendingRequestCount?: number;
  isMember?: boolean;
  myRequestStatus?: "pending" | "approved" | "rejected" | null;
  members?: Array<{ email: string; name: string; role: string }>;
  sharedItems?: Array<{ type: string; title: string; link: string; sharedBy: string }>;
  createdAt: string;
}

export function GroupListView() {
  const router = useRouter();
  const [myGroups, setMyGroups] = useState<GroupSummary[]>([]);
  const [publicGroups, setPublicGroups] = useState<GroupSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [groupTab, setGroupTab] = useState<"mine" | "public">("mine");
  const [myPage, setMyPage] = useState(1);
  const [publicPage, setPublicPage] = useState(1);
  const PAGE_SIZE = 10;

  // 모달 상태
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupDesc, setNewGroupDesc] = useState("");
  const [newGroupCategory, setNewGroupCategory] = useState("시험대비");

  const [isJoinOpen, setIsJoinOpen] = useState(false);
  const [inputInviteCode, setInputInviteCode] = useState("");

  const [applyTarget, setApplyTarget] = useState<GroupSummary | null>(null);
  const [applyMessage, setApplyMessage] = useState("");
  const [isApplying, setIsApplying] = useState(false);

  const loadGroups = async () => {
    try {
      const res = await fetch("/api/groups", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setMyGroups(data.myGroups || []);
        setPublicGroups(data.publicGroups || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const res = await fetch("/api/groups", { cache: "no-store" });
        if (res.ok && !ignore) {
          const data = await res.json();
          setMyGroups(data.myGroups || []);
          setPublicGroups(data.publicGroups || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, []);

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) {
      toast.error("그룹 이름을 입력해주세요.");
      return;
    }

    try {
      const res = await fetch("/api/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newGroupName,
          description: newGroupDesc,
          category: newGroupCategory,
        }),
      });

      if (res.ok) {
        toast.success("스터디 그룹을 생성했습니다.");
        setIsCreateOpen(false);
        setNewGroupName("");
        setNewGroupDesc("");
        await loadGroups();
      } else {
        const err = await res.json();
        toast.error(err.error || "그룹 생성에 실패했습니다.");
      }
    } catch {
      toast.error("네트워크 오류가 발생했습니다.");
    }
  };

  // 초대 코드 입력 시 즉시 그룹 참여
  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = inputInviteCode.trim().toUpperCase();
    if (!code) {
      toast.error("초대 코드를 입력해주세요.");
      return;
    }

    try {
      const res = await fetch("/api/groups/join-by-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inviteCode: code }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        toast.success(data.message || "스터디 그룹에 참여했습니다!");
        setIsJoinOpen(false);
        setInputInviteCode("");
        if (data.groupId) {
          router.push(`/groups/${data.groupId}`);
        } else {
          await loadGroups();
        }
      } else {
        toast.error(data.error || "초대 코드를 확인해주세요.");
      }
    } catch {
      toast.error("가입 처리 중 오류가 발생했습니다.");
    }
  };

  // 공개 그룹 가입 신청 (스터디장 승인 대기)
  const handleApplyJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyTarget) return;
    setIsApplying(true);
    try {
      const res = await fetch(`/api/groups/${applyTarget._id}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: applyMessage.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        toast.success(data.message || "가입을 신청했습니다. 스터디장 승인 후 참여됩니다.");
        setApplyTarget(null);
        setApplyMessage("");
        await loadGroups();
      } else {
        toast.error(data.error || "가입 신청에 실패했습니다.");
      }
    } catch {
      toast.error("네트워크 오류가 발생했습니다.");
    } finally {
      setIsApplying(false);
    }
  };

  const q = searchQuery.trim().toLowerCase();
  const filteredMyGroups = myGroups.filter((g) => !q || g.name.toLowerCase().includes(q));
  const filteredPublicGroups = publicGroups.filter(
    (g) =>
      !q ||
      g.name.toLowerCase().includes(q) ||
      (g.description || "").toLowerCase().includes(q)
  );
  const safeMyPage = Math.min(myPage, Math.max(1, Math.ceil(filteredMyGroups.length / PAGE_SIZE)));
  const pagedMyGroups = filteredMyGroups.slice((safeMyPage - 1) * PAGE_SIZE, safeMyPage * PAGE_SIZE);
  const safePublicPage = Math.min(publicPage, Math.max(1, Math.ceil(filteredPublicGroups.length / PAGE_SIZE)));
  const pagedPublicGroups = filteredPublicGroups.slice((safePublicPage - 1) * PAGE_SIZE, safePublicPage * PAGE_SIZE);

  return (
    <div className="w-full space-y-4">
      <PageHeader
        title="스터디 그룹"
        actions={
          <>
            <button
              type="button"
              onClick={() => setIsJoinOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-container hover:bg-surface-container-high border border-outline-variant text-on-surface font-medium ui-button transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              <KeyRound size={13} className="text-primary" />
              <span>초대코드 입력</span>
            </button>

            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary font-medium ui-button hover:opacity-90 transition-[color,background-color,border-color,opacity,transform] cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Plus size={13} />
              <span>그룹 만들기</span>
            </button>
          </>
        }
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-outline-variant">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setGroupTab("mine")}
            className={`px-3 py-2 border-b-2 -mb-px text-xs sm:text-sm transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
              groupTab === "mine"
                ? "border-primary text-primary font-semibold"
                : "border-transparent text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <span>참여 중</span>
            <span className="text-[11px] tabular-nums opacity-75">{filteredMyGroups.length}</span>
          </button>
          <button
            type="button"
            onClick={() => setGroupTab("public")}
            className={`px-3 py-2 border-b-2 -mb-px text-xs sm:text-sm transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
              groupTab === "public"
                ? "border-primary text-primary font-semibold"
                : "border-transparent text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <span>공개 그룹</span>
            <span className="text-[11px] tabular-nums opacity-75">{filteredPublicGroups.length}</span>
          </button>
        </div>

        <div className="relative pb-2 sm:pb-1.5 w-full sm:w-56">
          <Search
            size={13}
            className="absolute left-2.5 top-[15px] sm:top-[13px] -translate-y-1/2 text-on-surface-variant"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setMyPage(1);
              setPublicPage(1);
            }}
            placeholder="그룹 이름 검색"
            className="w-full pl-8 pr-3 py-1.5 bg-surface-container-lowest border border-outline-variant rounded-md text-xs text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 transition-colors"
          />
        </div>
      </div>

      {groupTab === "mine" ? (
      <div className="space-y-3">
        {isLoading ? (
          <div className="p-8 text-center border border-outline-variant rounded-lg bg-surface-container-lowest">
            <span className="ui-caption text-on-surface-variant">그룹 목록을 불러오는 중입니다.</span>
          </div>
        ) : filteredMyGroups.length === 0 ? (
          <div className="p-8 text-center border border-dashed border-outline-variant rounded-lg space-y-1.5">
            <Users size={22} className="mx-auto text-on-surface-variant/45" />
            <p className="text-sm font-medium text-on-surface">참여 중인 그룹이 없습니다</p>
            <p className="ui-caption text-on-surface-variant">
              그룹을 만들거나 초대 코드로 참여하세요.
            </p>
          </div>
        ) : (
          <div className="border border-outline-variant rounded-lg bg-surface-container-lowest divide-y divide-outline-variant/60 overflow-hidden">
            {pagedMyGroups.map((grp) => (
              <Link
                key={grp._id}
                href={`/groups/${grp._id}`}
                className="px-4 py-3.5 hover:bg-surface-container-low/60 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2 group"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-on-surface group-hover:text-primary transition-colors">
                      {grp.name}
                    </span>
                    <span className="text-[11px] px-1.5 py-0.5 rounded-sm bg-surface-container-low text-on-surface-variant border border-outline-variant/60">
                      {grp.category}
                    </span>
                    {(grp.pendingRequestCount || 0) > 0 && (
                      <span className="text-[11px] px-1.5 py-0.5 rounded-sm bg-amber-500/15 text-amber-700 dark:text-amber-400 font-medium tabular-nums">
                        가입 대기 {grp.pendingRequestCount}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-on-surface-variant truncate">
                    {grp.description || "설명이 없습니다."}
                  </p>
                </div>

                <div className="flex items-center gap-4 text-xs text-on-surface-variant shrink-0 tabular-nums">
                  {grp.inviteCode && (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                      <KeyRound size={11} />
                      {grp.inviteCode}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <Users size={12} />
                    {grp.memberCount ?? grp.members?.length ?? 0}명
                  </span>
                  <span className="inline-flex items-center gap-1 text-primary font-medium">
                    <Share2 size={12} />
                    {grp.sharedCount ?? grp.sharedItems?.length ?? 0}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
        <Pagination
          currentPage={safeMyPage}
          totalItems={filteredMyGroups.length}
          pageSize={PAGE_SIZE}
          onPageChange={setMyPage}
        />
      </div>
      ) : (
      <div className="space-y-3">
        {filteredPublicGroups.length === 0 ? (
          <div className="p-6 text-center border border-dashed border-outline-variant rounded-lg ui-caption text-on-surface-variant">
            공개된 스터디 그룹이 없습니다.
          </div>
        ) : (
          <div className="border border-outline-variant rounded-lg bg-surface-container-lowest divide-y divide-outline-variant/60 overflow-hidden">
            {pagedPublicGroups.map((grp) => (
              <div
                key={grp._id}
                className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-sm font-semibold text-on-surface">{grp.name}</h4>
                    <span className="text-[11px] px-1.5 py-0.5 rounded-sm bg-surface-container-low text-on-surface-variant border border-outline-variant/60">
                      {grp.category}
                    </span>
                    <span className="text-[11px] text-on-surface-variant">
                      {grp.ownerName}
                    </span>
                  </div>
                  <p className="text-xs text-on-surface-variant truncate">
                    {grp.description || "설명이 없습니다."}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs text-on-surface-variant tabular-nums">
                    {grp.memberCount ?? grp.members?.length ?? 0}명
                  </span>
                  {grp.isMember ? (
                    <Link
                      href={`/groups/${grp._id}`}
                      className="px-3 py-1 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface font-medium text-xs transition-colors"
                    >
                      열기
                    </Link>
                  ) : grp.myRequestStatus === "pending" ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-500/12 text-amber-700 dark:text-amber-400 font-medium text-xs">
                      <Clock size={11} />
                      승인 대기
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setApplyTarget(grp);
                        setApplyMessage("");
                      }}
                      className="px-3 py-1 rounded-md bg-primary text-on-primary font-semibold text-xs hover:opacity-90 transition-opacity cursor-pointer"
                    >
                      {grp.myRequestStatus === "rejected" ? "다시 신청" : "가입 신청"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        <Pagination
          currentPage={safePublicPage}
          totalItems={filteredPublicGroups.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPublicPage}
        />
      </div>
      )}

      <CreateGroupModal
        isOpen={isCreateOpen}
        name={newGroupName}
        desc={newGroupDesc}
        category={newGroupCategory}
        onNameChange={setNewGroupName}
        onDescChange={setNewGroupDesc}
        onCategoryChange={setNewGroupCategory}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={handleCreateGroup}
      />

      <JoinByCodeModal
        isOpen={isJoinOpen}
        inviteCode={inputInviteCode}
        onInviteCodeChange={setInputInviteCode}
        onClose={() => setIsJoinOpen(false)}
        onSubmit={handleJoinByCode}
      />

      <ApplyJoinModal
        groupName={applyTarget?.name || null}
        message={applyMessage}
        isApplying={isApplying}
        onMessageChange={setApplyMessage}
        onClose={() => setApplyTarget(null)}
        onSubmit={handleApplyJoin}
      />
    </div>
  );
}
