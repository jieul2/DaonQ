"use client";

import React, { useState } from "react";
import { CheckCircle2, UserMinus, XCircle } from "lucide-react";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import type { GroupJoinRequest, GroupMember } from "./types";

interface GroupMembersTabProps {
  groupId: string;
  members: GroupMember[];
  joinRequests?: GroupJoinRequest[];
  canManage?: boolean;
  onRefresh?: () => Promise<void> | void;
}

export function GroupMembersTab({
  groupId,
  members,
  joinRequests = [],
  canManage = false,
  onRefresh,
}: GroupMembersTabProps) {
  const [busyEmail, setBusyEmail] = useState<string | null>(null);
  const pendingRequests = joinRequests.filter((r) => r.status === "pending");

  const handleReviewRequest = async (email: string, action: "approve" | "reject") => {
    setBusyEmail(email);
    try {
      const res = await fetch(`/api/groups/${groupId}/members`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, email }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "처리에 실패했습니다.");
        return;
      }
      toast.success(
        action === "approve"
          ? "가입 신청을 승인했습니다."
          : "가입 신청을 거부했습니다."
      );
      await onRefresh?.();
    } catch {
      toast.error("네트워크 오류가 발생했습니다.");
    } finally {
      setBusyEmail(null);
    }
  };

  const handleRemoveMember = async (member: GroupMember) => {
    const ok = await alertModal.confirm({
      title: "멤버 내보내기",
      message: `${member.name || member.email}님을 이 스터디 그룹에서 내보내시겠습니까?`,
      confirmText: "내보내기",
      cancelText: "취소",
      isDestructive: true,
    });
    if (!ok) return;

    setBusyEmail(member.email);
    try {
      const res = await fetch(
        `/api/groups/${groupId}/members?email=${encodeURIComponent(member.email)}`,
        { method: "DELETE" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "멤버 내보내기에 실패했습니다.");
        return;
      }
      toast.success(`${member.name || member.email}님을 그룹에서 내보냈습니다.`);
      await onRefresh?.();
    } catch {
      toast.error("네트워크 오류가 발생했습니다.");
    } finally {
      setBusyEmail(null);
    }
  };

  return (
    <div className="space-y-4">
      {canManage && pendingRequests.length > 0 && (
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-2">
            <h3 className="ui-section-title text-on-surface">가입 신청 대기</h3>
            <span className="ui-badge px-2 py-0.5 rounded bg-amber-500/12 text-amber-700 dark:text-amber-400 border border-amber-500/25 font-mono tabular-nums">
              {pendingRequests.length}건
            </span>
          </div>

          <div className="divide-y divide-outline-variant">
            {pendingRequests.map((req) => (
              <div
                key={req.email}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="ui-body font-semibold text-on-surface">{req.name}</span>
                    <span className="ui-caption text-on-surface-variant font-mono truncate">
                      {req.email}
                    </span>
                  </div>
                  {req.message && (
                    <p className="ui-caption text-on-surface whitespace-pre-wrap break-keep">
                      {req.message}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={busyEmail === req.email}
                    onClick={() => handleReviewRequest(req.email, "approve")}
                    className="ui-button inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary text-on-primary text-xs hover:opacity-90 cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 size={13} />
                    <span>승인</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyEmail === req.email}
                    onClick={() => handleReviewRequest(req.email, "reject")}
                    className="ui-button inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-outline-variant bg-surface-container-low hover:bg-error/10 hover:text-error text-xs text-on-surface-variant cursor-pointer disabled:opacity-50"
                  >
                    <XCircle size={13} />
                    <span>거부</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 space-y-3">
        <h3 className="ui-section-title text-on-surface">그룹 멤버 목록 ({members.length}명)</h3>
        <div className="divide-y divide-outline-variant">
          {members.map((m) => (
            <div key={m.email} className="py-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center font-semibold text-xs text-primary shrink-0">
                  {(m.name || m.email || "U").slice(0, 1)}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="ui-body font-semibold text-on-surface truncate">
                      {m.name}
                    </span>
                    {m.role === "owner" && (
                      <span className="ui-badge px-1.5 py-0.5 rounded bg-primary/10 text-primary font-semibold shrink-0">
                        스터디장
                      </span>
                    )}
                  </div>
                  <span className="ui-caption text-on-surface-variant font-mono truncate block">
                    {m.email}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[11px] text-on-surface-variant">
                  {new Date(m.joinedAt).toLocaleDateString()} 가입
                </span>
                {canManage && m.role !== "owner" && (
                  <button
                    type="button"
                    disabled={busyEmail === m.email}
                    onClick={() => handleRemoveMember(m)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-outline-variant text-[11px] text-on-surface-variant hover:text-error hover:bg-error/10 cursor-pointer disabled:opacity-50"
                    title="멤버 내보내기"
                  >
                    <UserMinus size={12} />
                    <span>내보내기</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
