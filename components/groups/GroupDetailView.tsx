"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { ArrowLeft, Copy, KeyRound, MessageSquare, Plus, Share2, Trash2, Users } from "lucide-react";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import type { GroupDetail } from "./types";
import { GroupSharedTab } from "./GroupSharedTab";
import { GroupChatTab } from "./GroupChatTab";
import { GroupMembersTab } from "./GroupMembersTab";
import { GroupShareModal } from "./modals/GroupShareModal";

export function GroupDetailView({ groupId }: { groupId: string }) {
  const router = useRouter();
  const { data: session } = useSession();
  const userEmail = session?.user?.email;
  const isAdmin = session?.user?.role === "admin";

  const [group, setGroup] = useState<GroupDetail | null>(null);
  const [activeTab, setActiveTab] = useState<"shared" | "chat" | "members">("shared");
  const [isLoading, setIsLoading] = useState(true);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  const refreshGroup = async () => {
    try {
      const res = await fetch(`/api/groups/${groupId}`);
      if (res.ok) {
        const data = await res.json();
        setGroup(data.group);
      }
    } catch {}
  };

  useEffect(() => {
    let ignore = false;
    async function loadGroup() {
      try {
        const res = await fetch(`/api/groups/${groupId}`);
        if (res.ok && !ignore) {
          const data = await res.json();
          setGroup(data.group);
        }
      } catch {
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }
    loadGroup();
    return () => {
      ignore = true;
    };
  }, [groupId]);

  const handleCopyInviteCode = () => {
    if (!group) return;
    navigator.clipboard.writeText(group.inviteCode);
    toast.success(`초대코드 '${group.inviteCode}'가 복사되었습니다.`);
  };

  const handleDeleteGroup = async () => {
    const ok = await alertModal.confirm({
      title: "스터디 그룹 삭제",
      message:
        "정말로 이 스터디 그룹을 삭제하시겠습니까? 등록된 모든 자료와 채팅 내역이 영구 삭제됩니다.",
      confirmText: "삭제",
      cancelText: "취소",
      isDestructive: true,
    });
    if (!ok) return;

    try {
      const res = await fetch(`/api/groups/${groupId}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("스터디 그룹이 삭제되었습니다.");
        router.push("/groups");
      } else {
        const data = await res.json();
        toast.error(data.error || "그룹 삭제 실패");
      }
    } catch {
      toast.error("네트워크 오류가 발생했습니다.");
    }
  };

  if (isLoading) {
    return (
      <div className="py-20 text-center text-xs text-on-surface-variant">
        그룹 정보를 불러오는 중...
      </div>
    );
  }

  if (!group) {
    return (
      <div className="py-20 text-center space-y-3">
        <p className="ui-body text-on-surface">그룹을 찾을 수 없습니다.</p>
        <Link href="/groups" className="text-primary text-xs underline">
          그룹 목록으로 돌아가기
        </Link>
      </div>
    );
  }

  const normalizedUserEmail = (userEmail || "").trim().toLowerCase();
  const canManage = Boolean(
    group &&
      (group.ownerEmail?.toLowerCase() === normalizedUserEmail ||
        isAdmin ||
        group.members.some(
          (m) => m.email?.toLowerCase() === normalizedUserEmail && m.role === "admin"
        ))
  );
  const pendingJoinCount = (group?.joinRequests || []).filter((r) => r.status === "pending").length;

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-outline-variant">
        <div className="space-y-1 min-w-0 flex-1 w-full">
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            <Link
              href="/groups"
              className="p-1 rounded-md hover:bg-surface-container text-on-surface-variant hover:text-on-surface transition-colors shrink-0"
            >
              <ArrowLeft size={16} />
            </Link>
            <h1 className="ui-page-title text-on-surface break-keep truncate max-w-[240px] sm:max-w-md md:max-w-xl">
              {group.name}
            </h1>
            <span className="ui-badge px-2 py-0.5 rounded bg-surface-container text-on-surface-variant border border-outline-variant shrink-0">
              {group.category}
            </span>
          </div>
          <p className="ui-page-subtitle break-keep text-xs sm:text-sm text-on-surface-variant line-clamp-2 md:line-clamp-none">
            {group.description || "함께 공부하는 스터디 그룹입니다."}
          </p>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar scrollbar-none flex-nowrap py-1 max-w-full w-full md:w-auto md:shrink-0">
          <button
            type="button"
            onClick={handleCopyInviteCode}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-surface-container hover:bg-surface-container-high border border-outline-variant text-on-surface ui-caption font-mono font-semibold cursor-pointer transition-colors shrink-0 whitespace-nowrap"
            title="초대코드 복사"
          >
            <KeyRound size={12} className="text-primary" />
            <span>{group.inviteCode}</span>
            <Copy size={11} className="text-on-surface-variant" />
          </button>

          <button
            type="button"
            onClick={() => setIsShareModalOpen(true)}
            className="ui-button flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 transition-opacity cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Plus size={13} />
            <span>기능·자료 공유</span>
          </button>

          {(group.ownerEmail?.toLowerCase() === normalizedUserEmail || isAdmin) && (
            <button
              type="button"
              onClick={handleDeleteGroup}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-error/10 hover:bg-error/20 border border-error/30 text-error font-medium ui-caption transition-colors cursor-pointer shrink-0 whitespace-nowrap"
              title="스터디 그룹 삭제"
            >
              <Trash2 size={12} />
              <span className="hidden sm:inline">그룹 삭제</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1 border-b border-outline-variant pb-1 overflow-x-auto no-scrollbar scrollbar-none">
        <button
          type="button"
          onClick={() => setActiveTab("shared")}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-md ui-body font-medium transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
            activeTab === "shared"
              ? "bg-surface-container text-primary font-semibold"
              : "text-on-surface-variant hover:text-on-surface"
          }`}
        >
          <Share2 size={13} />
          <span>공유된 학습 자료</span>
          <span className="ui-badge px-1.5 py-0.5 rounded bg-surface-container-low text-on-surface-variant tabular-nums">
            {group.sharedItems?.length || 0}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("chat")}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-md ui-body font-medium transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
            activeTab === "chat"
              ? "bg-surface-container text-primary font-semibold"
              : "text-on-surface-variant hover:text-on-surface"
          }`}
        >
          <MessageSquare size={13} />
          <span>그룹 채널 채팅</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("members")}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-md ui-body font-medium transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
            activeTab === "members"
              ? "bg-surface-container text-primary font-semibold"
              : "text-on-surface-variant hover:text-on-surface"
          }`}
        >
          <Users size={13} />
          <span>스터디원</span>
          <span className="ui-badge px-1.5 py-0.5 rounded bg-surface-container-low text-on-surface-variant tabular-nums">
            {group.members.length}명
          </span>
          {canManage && pendingJoinCount > 0 && (
            <span className="ui-badge px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 font-bold tabular-nums">
              대기 {pendingJoinCount}
            </span>
          )}
        </button>
      </div>

      {activeTab === "shared" && <GroupSharedTab sharedItems={group.sharedItems} />}

      {activeTab === "chat" && (
        <GroupChatTab
          groupId={groupId}
          channels={group.channels?.length ? group.channels : ["일반"]}
          userEmail={userEmail}
          isAdmin={isAdmin}
        />
      )}

      {activeTab === "members" && (
        <GroupMembersTab
          groupId={groupId}
          members={group.members}
          joinRequests={group.joinRequests}
          canManage={canManage}
          onRefresh={refreshGroup}
        />
      )}

      <GroupShareModal
        isOpen={isShareModalOpen}
        groupId={groupId}
        onClose={() => setIsShareModalOpen(false)}
        onShared={refreshGroup}
      />
    </div>
  );
}
