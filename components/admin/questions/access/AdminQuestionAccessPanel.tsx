"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, Loader2, PencilLine, RefreshCw, XCircle } from "lucide-react";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import type {
  AdminQuestionAccessGrant,
  AdminQuestionAccessRequest,
  AdminQuestionAccessRequestStatus,
  AdminQuestionCatalogSubject,
  GrantEditorTarget,
} from "./types";
import { AccessGrantEditorModal } from "./AccessGrantEditorModal";
import { GrantedUsersSection } from "./GrantedUsersSection";

interface AdminQuestionAccessPanelProps {
  onPendingCountChange?: (count: number) => void;
}

const REQUEST_STATUS_META: Record<
  AdminQuestionAccessRequestStatus,
  { label: string; badgeClass: string }
> = {
  pending: {
    label: "대기중",
    badgeClass: "bg-amber-500/12 text-amber-700 dark:text-amber-400 border-amber-500/25",
  },
  approved: {
    label: "승인됨",
    badgeClass: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border-emerald-500/25",
  },
  modified: {
    label: "권한 변경됨",
    badgeClass: "bg-sky-500/12 text-sky-700 dark:text-sky-400 border-sky-500/25",
  },
  revoked: {
    label: "권한 해제됨",
    badgeClass: "bg-surface-container text-on-surface-variant border-outline-variant",
  },
  rejected: {
    label: "거부됨",
    badgeClass: "bg-error/10 text-error border-error/25",
  },
};

const FILTER_TABS: Array<{ id: AdminQuestionAccessRequestStatus | "all"; label: string }> = [
  { id: "pending", label: "대기중" },
  { id: "approved", label: "승인됨" },
  { id: "modified", label: "변경됨" },
  { id: "revoked", label: "해제됨" },
  { id: "rejected", label: "거부됨" },
  { id: "all", label: "전체" },
];

export function AdminQuestionAccessPanel({
  onPendingCountChange,
}: AdminQuestionAccessPanelProps) {
  const [requests, setRequests] = useState<AdminQuestionAccessRequest[]>([]);
  const [grants, setGrants] = useState<AdminQuestionAccessGrant[]>([]);
  const [catalog, setCatalog] = useState<AdminQuestionCatalogSubject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [reqFilter, setReqFilter] = useState<AdminQuestionAccessRequestStatus | "all">("pending");
  const [editorTarget, setEditorTarget] = useState<GrantEditorTarget | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/questions/access?mode=admin", { cache: "no-store" });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || "접근 권한 목록을 불러오지 못했습니다.");
        return;
      }
      const data = await res.json();
      setRequests(Array.isArray(data.requests) ? data.requests : []);
      setGrants(Array.isArray(data.grants) ? data.grants : []);
      setCatalog(Array.isArray(data.catalog) ? data.catalog : []);
      if (typeof data.pendingCount === "number") {
        onPendingCountChange?.(data.pendingCount);
      }
    } catch {
      toast.error("네트워크 오류가 발생했습니다.");
    } finally {
      setIsLoading(false);
    }
  }, [onPendingCountChange]);

  useEffect(() => {
    let ignore = false;
    async function init() {
      try {
        const res = await fetch("/api/questions/access?mode=admin", { cache: "no-store" });
        if (res.ok && !ignore) {
          const data = await res.json();
          setRequests(Array.isArray(data.requests) ? data.requests : []);
          setGrants(Array.isArray(data.grants) ? data.grants : []);
          setCatalog(Array.isArray(data.catalog) ? data.catalog : []);
          if (typeof data.pendingCount === "number") {
            onPendingCountChange?.(data.pendingCount);
          }
        }
      } catch {
        if (!ignore) toast.error("접근 권한 목록을 불러오지 못했습니다.");
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }
    init();
    return () => {
      ignore = true;
    };
  }, [onPendingCountChange]);

  const grantMap = useMemo(() => {
    const map = new Map<string, AdminQuestionAccessGrant>();
    grants.forEach((g) => map.set(g.userEmail.toLowerCase(), g));
    return map;
  }, [grants]);

  const filteredRequests = useMemo(() => {
    if (reqFilter === "all") return requests;
    return requests.filter((r) => r.status === reqFilter);
  }, [requests, reqFilter]);

  const pendingCount = useMemo(
    () => requests.filter((r) => r.status === "pending").length,
    [requests]
  );

  const handleRejectRequest = async (req: AdminQuestionAccessRequest) => {
    const confirmed = await alertModal.confirm({
      title: "접근 요청 거부",
      message: `${req.userName || req.userEmail}님의 기출문제 접근 요청을 거부하시겠습니까?`,
      confirmText: "거부",
      cancelText: "취소",
      isDestructive: true,
    });
    if (!confirmed) return;

    try {
      const res = await fetch("/api/questions/access", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reject",
          requestId: req._id,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || "거부 처리 실패");
        return;
      }
      toast.success("요청을 거부했습니다.");
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("daonq:question-access-updated"));
      }
      await loadData();
    } catch {
      toast.error("네트워크 오류");
    }
  };

  const handleRevokeGrant = async (email: string, name?: string) => {
    const confirmed = await alertModal.confirm({
      title: "접근 권한 전체 해제",
      message: `${name || email}님의 모든 기출문제 접근 권한을 해제하시겠습니까?`,
      confirmText: "해제",
      cancelText: "취소",
      isDestructive: true,
    });
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/questions/access?email=${encodeURIComponent(email)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        toast.error("권한 해제 실패");
        return;
      }
      toast.success("접근 권한을 해제했습니다.");
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("daonq:question-access-updated"));
      }
      await loadData();
    } catch {
      toast.error("네트워크 오류");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-outline-variant">
        <div>
          <h2 className="ui-section-title text-on-surface">접근 권한 관리</h2>
          <p className="ui-caption text-on-surface-variant mt-0.5">
            접근 요청을 승인·수정하거나 이메일로 직접 열람 권한을 부여합니다.
          </p>
        </div>
        <button
          type="button"
          onClick={loadData}
          disabled={isLoading}
          className="ui-caption inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface cursor-pointer disabled:opacity-50 self-start sm:self-auto"
        >
          <RefreshCw size={13} className={isLoading ? "animate-spin text-primary" : ""} />
          <span>새로고침</span>
        </button>
      </div>

      {/* 1. 접근 요청 내역 */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-outline-variant">
          <div className="flex items-center gap-2 pb-2">
            <h3 className="ui-card-title text-on-surface">접근 요청 내역</h3>
            <span className="ui-badge px-1.5 py-0.5 rounded bg-amber-500/12 text-amber-700 dark:text-amber-400 border border-amber-500/25 tabular-nums">
              대기 {pendingCount}
            </span>
          </div>

          <div className="flex items-center gap-4 overflow-x-auto no-scrollbar scrollbar-none">
            {FILTER_TABS.map((t) => {
              const active = reqFilter === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setReqFilter(t.id)}
                  className={`relative pb-2 text-xs font-medium cursor-pointer shrink-0 transition-colors ${
                    active
                      ? "text-primary font-semibold"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  {t.label}
                  {active && (
                    <span className="absolute left-0 right-0 bottom-0 h-0.5 bg-primary rounded-full" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {isLoading ? (
          <div className="py-10 text-center border-b border-outline-variant">
            <Loader2 size={18} className="animate-spin text-primary mx-auto mb-1.5" />
            <p className="ui-caption text-on-surface-variant">불러오는 중...</p>
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="py-8 text-center ui-caption text-on-surface-variant border-b border-outline-variant">
            해당 상태의 접근 요청이 없습니다.
          </div>
        ) : (
          <div className="divide-y divide-outline-variant/70 border-b border-outline-variant">
            {filteredRequests.map((req) => {
              const existingGrant = grantMap.get(req.userEmail.toLowerCase());
              const statusMeta = REQUEST_STATUS_META[req.status] || REQUEST_STATUS_META.pending;
              const canModify =
                req.status === "approved" ||
                req.status === "modified" ||
                req.status === "revoked";
              const historyCount = Array.isArray(req.history) ? req.history.length : 0;

              return (
                <div
                  key={req._id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium text-on-surface">
                        {req.userName || "사용자"}
                      </span>
                      <span className="text-xs text-on-surface-variant">
                        {req.userEmail}
                      </span>
                      <span className={`ui-badge px-1.5 py-0.5 rounded border ${statusMeta.badgeClass}`}>
                        {statusMeta.label}
                      </span>
                      {historyCount > 1 && (
                        <span className="text-[11px] tabular-nums text-on-surface-variant">
                          변경 {historyCount - 1}회
                        </span>
                      )}
                    </div>

                    {req.requestedMessage && (
                      <p className="ui-caption text-on-surface whitespace-pre-wrap break-keep">
                        {req.requestedMessage}
                      </p>
                    )}

                    {(req.status === "approved" || req.status === "modified") && (
                      <div className="flex items-center gap-1 flex-wrap pt-0.5">
                        {req.grantAll ? (
                          <span className="ui-badge px-1.5 py-0.5 rounded bg-primary/10 text-primary">
                            전체 허용
                          </span>
                        ) : (
                          (req.grantedPairs || []).map((g, i) => (
                            <span
                              key={`${g.subject}-${g.examType}-${i}`}
                              className="ui-badge px-1.5 py-0.5 rounded bg-surface-container-low text-on-surface-variant border border-outline-variant"
                            >
                              {g.subject} · {g.examType}
                            </span>
                          ))
                        )}
                      </div>
                    )}

                    {req.adminNote && (
                      <p className="text-[11px] text-on-surface-variant">
                        메모: {req.adminNote}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {req.status === "pending" && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setEditorTarget({
                              mode: "approve",
                              requestId: req._id,
                              userEmail: req.userEmail,
                              userName: req.userName,
                              requestedMessage: req.requestedMessage,
                              initialGrantAll: Boolean(existingGrant?.grantAll),
                              initialGrants: existingGrant?.grants || [],
                              initialNote: existingGrant?.note || "",
                            })
                          }
                          className="ui-button inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-primary text-on-primary text-xs hover:opacity-90 cursor-pointer"
                        >
                          <CheckCircle2 size={13} />
                          <span>권한 지정·승인</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRejectRequest(req)}
                          className="ui-button inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-error/10 hover:text-error text-xs text-on-surface-variant cursor-pointer"
                        >
                          <XCircle size={13} />
                          <span>거부</span>
                        </button>
                      </>
                    )}

                    {canModify && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditorTarget({
                            mode: "grant",
                            userEmail: req.userEmail,
                            userName: req.userName,
                            initialGrantAll: Boolean(existingGrant?.grantAll),
                            initialGrants: existingGrant?.grants || [],
                            initialNote: existingGrant?.note || req.adminNote || "",
                          })
                        }
                        className="ui-button inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-xs text-on-surface cursor-pointer"
                      >
                        <PencilLine size={13} />
                        <span>권한 수정</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. 권한 부여된 사용자 목록 및 이메일 직접 부여 */}
      <GrantedUsersSection
        grants={grants}
        grantMap={grantMap}
        isLoading={isLoading}
        onEditGrant={setEditorTarget}
        onRevokeGrant={handleRevokeGrant}
      />

      <AccessGrantEditorModal
        target={editorTarget}
        catalog={catalog}
        onClose={() => setEditorTarget(null)}
        onSaved={loadData}
      />
    </div>
  );
}
