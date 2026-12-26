"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Lock,
  PencilLine,
  Send,
  ShieldCheck,
  ShieldOff,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "@/lib/toast";

export type UserQuestionAccessRequestStatus =
  | "pending"
  | "approved"
  | "modified"
  | "rejected"
  | "revoked";

export interface UserQuestionAccessPair {
  subject: string;
  examType: string;
}

export interface UserQuestionGrant {
  grantAll: boolean;
  grants: UserQuestionAccessPair[];
  note?: string;
}

export interface UserQuestionAccessHistoryEntry {
  status: UserQuestionAccessRequestStatus;
  grantAll: boolean;
  grantedPairs: UserQuestionAccessPair[];
  adminNote?: string;
  updatedAt: string;
}

export interface UserQuestionAccessRequest {
  _id: string;
  requestedMessage?: string;
  status: UserQuestionAccessRequestStatus;
  grantedPairs?: UserQuestionAccessPair[];
  grantAll?: boolean;
  adminNote?: string;
  createdAt: string;
  reviewedAt?: string;
  history?: UserQuestionAccessHistoryEntry[];
}

interface ExamAccessRequestPanelProps {
  requests: UserQuestionAccessRequest[];
  currentGrant?: UserQuestionGrant | null;
  hasExistingAccess: boolean;
  isModal?: boolean;
  onClose?: () => void;
  onSubmitted: () => Promise<void> | void;
}

const STATUS_META: Record<
  UserQuestionAccessRequestStatus,
  { label: string; badgeClass: string; icon: React.ComponentType<{ size?: number }> }
> = {
  pending: {
    label: "승인 대기",
    badgeClass: "bg-amber-500/12 text-amber-700 dark:text-amber-400 border-amber-500/25",
    icon: Clock,
  },
  approved: {
    label: "승인됨",
    badgeClass: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border-emerald-500/25",
    icon: CheckCircle2,
  },
  modified: {
    label: "권한 변경됨",
    badgeClass: "bg-sky-500/12 text-sky-700 dark:text-sky-400 border-sky-500/25",
    icon: PencilLine,
  },
  revoked: {
    label: "권한 해제됨",
    badgeClass: "bg-surface-container text-on-surface-variant border-outline-variant",
    icon: ShieldOff,
  },
  rejected: {
    label: "거부됨",
    badgeClass: "bg-error/10 text-error border-error/25",
    icon: XCircle,
  },
};

function formatDateTime(value?: string) {
  if (!value) return "";
  return new Date(value).toLocaleString("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function renderPairsSummary(grantAll?: boolean, pairs?: UserQuestionAccessPair[]) {
  if (grantAll) return "전체 과목·회차";
  if (!pairs || pairs.length === 0) return "허용 항목 없음";
  return pairs.map((p) => `${p.subject} · ${p.examType}`).join(", ");
}

export function ExamAccessRequestPanel({
  requests,
  currentGrant,
  hasExistingAccess,
  isModal = false,
  onClose,
  onSubmitted,
}: ExamAccessRequestPanelProps) {
  const pendingRequest = requests.find((r) => r.status === "pending") || null;
  const [message, setMessage] = useState(pendingRequest?.requestedMessage || "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showOlder, setShowOlder] = useState(false);
  const [expandedHistoryIds, setExpandedHistoryIds] = useState<Set<string>>(() => new Set());

  const hasLiveGrant = Boolean(
    currentGrant && (currentGrant.grantAll || currentGrant.grants.length > 0)
  );

  // 기본 화면은 가장 최근 1건만 노출해 과도한 스크롤·정보 혼잡 방지
  const primaryRequest = pendingRequest || requests[0] || null;
  const olderRequests = primaryRequest
    ? requests.filter((r) => r._id !== primaryRequest._id)
    : [];

  const toggleHistory = (id: string) => {
    setExpandedHistoryIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/questions/access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestedMessage: message.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "권한 요청 전송에 실패했습니다.");
        return;
      }
      toast.success(
        data.updated
          ? "대기 중인 요청 내용을 업데이트했습니다."
          : "기출문제 접근 권한 요청을 관리자에게 전송했습니다."
      );
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("daonq:question-access-updated"));
      }
      await onSubmitted();
      if (isModal) {
        onClose?.();
      }
    } catch {
      toast.error("네트워크 오류가 발생했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderRequestCard = (req: UserQuestionAccessRequest) => {
    const meta = STATUS_META[req.status] || STATUS_META.pending;
    const Icon = meta.icon;
    const history = Array.isArray(req.history) ? req.history : [];
    const isHistoryOpen = expandedHistoryIds.has(req._id);
    const displayTime = req.reviewedAt || req.createdAt;

    return (
      <div
        key={req._id}
        className="p-3 rounded-lg bg-surface-container-low border border-outline-variant space-y-1.5"
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span
            className={`ui-badge inline-flex items-center gap-1 px-2 py-0.5 rounded border font-semibold ${meta.badgeClass}`}
          >
            <Icon size={11} />
            <span>{meta.label}</span>
          </span>
          <span className="text-[11px] text-on-surface-variant font-mono tabular-nums">
            {formatDateTime(displayTime)}
          </span>
        </div>

        {req.requestedMessage && (
          <p className="ui-caption text-on-surface whitespace-pre-wrap break-keep line-clamp-2">
            {req.requestedMessage}
          </p>
        )}

        {(req.status === "approved" || req.status === "modified") && (
          <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
            <span className="text-[11px] font-semibold text-on-surface-variant">
              {req.status === "modified" ? "변경 후:" : "허용:"}
            </span>
            {req.grantAll ? (
              <span className="ui-badge px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                전체 과목·회차
              </span>
            ) : (
              (req.grantedPairs || []).map((pair, idx) => (
                <span
                  key={`${pair.subject}-${pair.examType}-${idx}`}
                  className="ui-badge px-2 py-0.5 rounded bg-surface-container text-on-surface border border-outline-variant"
                >
                  {pair.subject} · {pair.examType}
                </span>
              ))
            )}
          </div>
        )}

        {req.status === "revoked" && (
          <p className="text-[11px] text-on-surface-variant">
            관리자에 의해 접근 권한이 해제되었습니다.
          </p>
        )}

        {req.adminNote && (
          <p className="text-[11px] text-on-surface-variant">메모: {req.adminNote}</p>
        )}

        {history.length > 1 && (
          <div className="pt-1">
            <button
              type="button"
              onClick={() => toggleHistory(req._id)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-on-surface-variant hover:text-primary cursor-pointer"
            >
              <span>변경 이력 {history.length}건</span>
              {isHistoryOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </button>
            {isHistoryOpen && (
              <div className="mt-1.5 pt-1.5 border-t border-outline-variant/60 space-y-1">
                {[...history].reverse().map((entry, idx) => {
                  const entryMeta = STATUS_META[entry.status] || STATUS_META.pending;
                  return (
                    <div
                      key={`${req._id}-h-${idx}`}
                      className="flex items-start justify-between gap-2 text-[11px] text-on-surface-variant"
                    >
                      <span className="min-w-0 break-keep">
                        <strong className="text-on-surface font-semibold">
                          {entryMeta.label}
                        </strong>
                        {entry.status === "approved" || entry.status === "modified"
                          ? ` · ${renderPairsSummary(entry.grantAll, entry.grantedPairs)}`
                          : ""}
                        {entry.adminNote ? ` (${entry.adminNote})` : ""}
                      </span>
                      <span className="font-mono tabular-nums shrink-0">
                        {formatDateTime(entry.updatedAt)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className={
        isModal
          ? "flex flex-col max-h-[88vh] bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden"
          : "bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6 space-y-5"
      }
    >
      <div
        className={
          isModal
            ? "px-5 py-4 border-b border-outline-variant flex items-start justify-between gap-3 shrink-0"
            : "space-y-1.5 border-b border-outline-variant pb-4"
        }
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Lock size={16} className="text-primary shrink-0" />
            <h2 className="ui-section-title text-on-surface">
              {hasExistingAccess ? "추가 과목·회차 접근 요청" : "기출문제 접근 권한이 필요합니다"}
            </h2>
          </div>
          <p className="ui-caption text-on-surface-variant leading-relaxed">
            {hasExistingAccess
              ? "다른 과목이나 회차가 필요한 경우 요청 내용을 남겨 주세요. 관리자가 확인 후 권한을 조정합니다."
              : "공식 기출문제는 관리자가 승인한 과목·회차만 열람할 수 있습니다. 내 문제 만들기나 공유받은 문제는 별도 승인 없이 이용할 수 있습니다."}
          </p>
        </div>

        {isModal && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container cursor-pointer shrink-0"
            aria-label="닫기"
          >
            <X size={16} />
          </button>
        )}
      </div>

      <div className={isModal ? "flex-1 overflow-y-auto p-5 space-y-4" : "space-y-4"}>
        {hasLiveGrant && currentGrant && (
          <div className="p-3 rounded-lg bg-surface-container-low border border-outline-variant space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-on-surface">
              <ShieldCheck size={14} className="text-primary" />
              <span>현재 내 접근 권한</span>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {currentGrant.grantAll ? (
                <span className="ui-badge px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                  전체 과목·회차
                </span>
              ) : (
                currentGrant.grants.map((pair, idx) => (
                  <span
                    key={`${pair.subject}-${pair.examType}-${idx}`}
                    className="ui-badge px-2 py-0.5 rounded bg-surface-container text-on-surface border border-outline-variant"
                  >
                    {pair.subject} · {pair.examType}
                  </span>
                ))
              )}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block ui-caption font-semibold text-on-surface mb-1.5">
              요청 내용 (필요한 과목·회차 또는 사유)
            </label>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={500}
              placeholder="예: 정보처리기사 2026년 1회차 기출문제 학습을 위해 접근 권한 요청합니다."
              className="w-full px-3 py-2.5 rounded-lg bg-surface-container-low border border-outline-variant text-xs sm:text-sm text-on-surface placeholder:text-on-surface-variant/70 focus:outline-hidden focus:border-primary resize-y"
            />
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="ui-caption text-on-surface-variant">
              {pendingRequest
                ? "대기 중인 요청이 있어 내용을 갱신합니다."
                : "요청 결과는 알림 센터로 안내됩니다."}
            </span>
            <div className="flex items-center gap-2">
              {isModal && onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  className="ui-button px-3.5 py-2 rounded-lg border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface text-xs cursor-pointer"
                >
                  취소
                </button>
              )}
              <button
                type="submit"
                disabled={isSubmitting}
                className="ui-button inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-60"
              >
                <Send size={14} />
                <span>
                  {isSubmitting
                    ? "전송 중..."
                    : pendingRequest
                    ? "요청 내용 수정"
                    : "접근 권한 요청하기"}
                </span>
              </button>
            </div>
          </div>
        </form>

        {primaryRequest && (
          <div className="space-y-2 pt-3 border-t border-outline-variant">
            <div className="flex items-center justify-between gap-2">
              <h3 className="ui-card-title text-on-surface">최근 요청 상태</h3>
              {olderRequests.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowOlder((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-on-surface-variant hover:text-primary cursor-pointer"
                >
                  <span>
                    {showOlder ? "이전 요청 접기" : `이전 요청 ${olderRequests.length}건`}
                  </span>
                  {showOlder ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                </button>
              )}
            </div>

            {renderRequestCard(primaryRequest)}

            {showOlder && olderRequests.length > 0 && (
              <div className="space-y-2 pt-1">
                {olderRequests.map((req) => renderRequestCard(req))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
