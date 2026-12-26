"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Users, Plus, KeyRound, Search, Share2, Clock } from "lucide-react";
import { toast } from "@/lib/toast";
import { PageHeader } from "@/components/common/PageHeader";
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
        toast.success("새 스터디 그룹이 생성되었습니다!");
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

  return (
    <div className="w-full space-y-4">
      <PageHeader
        title="스터디 그룹"
        subtitle="초대 코드로 바로 참여하거나 공개 그룹에 가입을 신청해 학습 자료와 채팅을 함께 사용하세요."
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
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary font-medium ui-button hover:opacity-90 transition-all cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Plus size={13} />
              <span>그룹 만들기</span>
            </button>
          </>
        }
      />

      <div className="relative">
        <Search
          size={14}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant"
        />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="스터디 그룹 이름 검색..."
          className="w-full pl-9 pr-4 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg text-xs text-on-surface placeholder:text-on-surface-variant/60 outline-hidden focus:border-primary transition-colors"
        />
      </div>

      <div className="space-y-3">
        <h2 className="ui-section-title flex items-center gap-2 text-on-surface">
          <span>참여 중인 스터디 그룹</span>
          <span className="ui-badge px-1.5 py-0.5 rounded-full bg-surface-container text-primary tabular-nums">
            {filteredMyGroups.length}
          </span>
        </h2>

        {isLoading ? (
          <div className="p-8 text-center bg-surface-container-lowest border border-outline-variant rounded-xl">
            <span className="ui-caption text-on-surface-variant">스터디 그룹을 불러오는 중...</span>
          </div>
        ) : filteredMyGroups.length === 0 ? (
          <div className="p-8 text-center bg-surface-container-lowest border border-outline-variant rounded-xl space-y-2">
            <Users size={28} className="mx-auto text-on-surface-variant/50" />
            <p className="ui-body text-on-surface">아직 참여 중인 스터디 그룹이 없습니다.</p>
            <p className="ui-caption text-on-surface-variant">
              새 그룹을 만들거나 초대 코드 입력, 또는 아래 공개 그룹에 가입을 신청해 보세요.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredMyGroups.map((grp) => (
              <Link
                key={grp._id}
                href={`/groups/${grp._id}`}
                className="group p-4 bg-surface-container-lowest hover:bg-surface-container-low border border-outline-variant hover:border-primary/50 rounded-xl transition-colors flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="ui-badge px-2 py-0.5 rounded bg-primary/10 text-primary font-semibold">
                        {grp.category}
                      </span>
                      {(grp.pendingRequestCount || 0) > 0 && (
                        <span className="ui-badge px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-400 font-semibold tabular-nums">
                          대기 {grp.pendingRequestCount}
                        </span>
                      )}
                    </div>
                    {grp.inviteCode && (
                      <span className="text-[11px] font-mono text-on-surface-variant flex items-center gap-1">
                        <KeyRound size={10} />
                        {grp.inviteCode}
                      </span>
                    )}
                  </div>

                  <h3 className="ui-card-title text-on-surface group-hover:text-primary transition-colors">
                    {grp.name}
                  </h3>

                  <p className="ui-caption text-on-surface-variant line-clamp-2">
                    {grp.description || "함께 공부하고 학습 자료를 공유하는 스터디 그룹입니다."}
                  </p>
                </div>

                <div className="pt-3 border-t border-outline-variant mt-3 flex items-center justify-between text-xs text-on-surface-variant">
                  <span className="flex items-center gap-1">
                    <Users size={12} />
                    {grp.memberCount ?? grp.members?.length ?? 0}명
                  </span>
                  <span className="flex items-center gap-1 text-primary font-medium">
                    <Share2 size={12} />
                    자료 {grp.sharedCount ?? grp.sharedItems?.length ?? 0}개
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-3 pt-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="ui-section-title text-on-surface">개설된 스터디 그룹</h2>
          <span className="ui-caption text-on-surface-variant">
            초대 코드가 없으면 가입 신청 후 스터디장 승인 시 참여됩니다.
          </span>
        </div>

        {filteredPublicGroups.length === 0 ? (
          <div className="p-6 text-center bg-surface-container-lowest border border-outline-variant rounded-xl ui-caption text-on-surface-variant">
            개설된 스터디 그룹이 없습니다.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredPublicGroups.map((grp) => (
              <div
                key={grp._id}
                className="p-4 bg-surface-container-lowest border border-outline-variant rounded-xl flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="ui-badge px-2 py-0.5 rounded bg-surface-container text-on-surface-variant font-semibold">
                      {grp.category}
                    </span>
                    <span className="text-[11px] text-on-surface-variant truncate">
                      {grp.ownerName}
                    </span>
                  </div>
                  <h4 className="ui-card-title text-on-surface mt-1.5">{grp.name}</h4>
                  <p className="ui-caption text-on-surface-variant mt-1 line-clamp-2">
                    {grp.description || "스터디 그룹입니다."}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-outline-variant">
                  <span className="text-xs text-on-surface-variant">
                    {grp.memberCount ?? grp.members?.length ?? 0}명 참여
                  </span>
                  {grp.isMember ? (
                    <Link
                      href={`/groups/${grp._id}`}
                      className="px-2.5 py-1 rounded bg-surface-container text-primary font-semibold text-xs hover:bg-surface-container-high transition-colors"
                    >
                      입장하기
                    </Link>
                  ) : grp.myRequestStatus === "pending" ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500/12 text-amber-700 dark:text-amber-400 border border-amber-500/25 font-semibold text-xs">
                      <Clock size={11} />
                      승인 대기중
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setApplyTarget(grp);
                        setApplyMessage("");
                      }}
                      className="px-2.5 py-1 rounded bg-primary text-on-primary font-semibold text-xs hover:opacity-90 transition-opacity cursor-pointer"
                    >
                      {grp.myRequestStatus === "rejected" ? "다시 신청" : "가입 신청"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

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
