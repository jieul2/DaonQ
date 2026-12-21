"use client";

import { Check, Edit3, MessageSquareText, Star, Undo2 } from "lucide-react";
import type { FeedbackItem } from "./types";

interface FeedbackCardProps {
  feedback: FeedbackItem;
  replyValue: string;
  isUpdating: boolean;
  onReplyChange: (value: string) => void;
  onUpdateStatus: (
    id: string,
    status: FeedbackItem["status"],
    replyText?: string
  ) => void;
  onEditQuestion: (questionId: string | undefined, fb: FeedbackItem) => void;
}

const TYPE_BADGES: Record<FeedbackItem["type"], { label: string; color: string }> = {
  report: {
    label: "문제 오류 신고",
    color: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25",
  },
  bug: {
    label: "버그 제보",
    color: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/25",
  },
  feature: {
    label: "기능 제안",
    color: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/25",
  },
  inquiry: {
    label: "문의 사항",
    color: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25",
  },
  feedback: {
    label: "일반 피드백",
    color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25",
  },
};

const STATUS_BADGES: Record<FeedbackItem["status"], { label: string; color: string }> = {
  pending: {
    label: "접수 대기",
    color: "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/25",
  },
  in_progress: {
    label: "처리 중",
    color: "text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/25",
  },
  resolved: {
    label: "해결 완료",
    color: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/25",
  },
  dismissed: {
    label: "제외됨",
    color: "text-on-surface-variant bg-surface-container border-outline-variant",
  },
};

function formatFeedbackBody(fb: FeedbackItem): string {
  if (fb.type === "report" && fb.content) {
    let clean = fb.content.replace(/\[과목\/회차\/문항\]:\s*.*$/, "").trim();
    if (!clean.includes("[문항 ID]:") && fb.questionId) {
      clean = `${clean}\n\n[문항 ID]: ${fb.questionId}`;
    } else if (clean.includes("[문항 ID]:") && fb.questionId) {
      clean = clean.replace(/\[문항 ID\]:\s*-?/, `[문항 ID]: ${fb.questionId}`);
    }
    return clean;
  }
  return fb.content;
}

export function FeedbackCard({
  feedback: fb,
  replyValue,
  isUpdating,
  onReplyChange,
  onUpdateStatus,
  onEditQuestion,
}: FeedbackCardProps) {
  const typeBadge = TYPE_BADGES[fb.type] || {
    label: "피드백",
    color: "bg-primary/10 text-primary border-primary/25",
  };
  const statusBadge = STATUS_BADGES[fb.status];
  const isCompleted = fb.status === "resolved" || fb.status === "dismissed";

  return (
    <div
      className={`bg-surface-container-lowest border rounded-xl p-4 space-y-3.5 transition-colors ${
        isCompleted
          ? "border-emerald-500/30 dark:border-emerald-500/20"
          : "border-outline-variant hover:border-primary/40"
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-outline-variant pb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`ui-badge px-2.5 py-0.5 rounded-md font-semibold border ${typeBadge.color}`}>
            {typeBadge.label}
          </span>
          <span className={`ui-badge px-2.5 py-0.5 rounded-md font-semibold border ${statusBadge.color}`}>
            {statusBadge.label}
          </span>
          {typeof fb.rating === "number" && fb.rating > 0 && (
            <div className="flex items-center gap-0.5 text-amber-400 ml-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  size={12}
                  className={
                    i < (fb.rating || 0)
                      ? "fill-amber-400"
                      : "text-on-surface-variant/30"
                  }
                />
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap text-on-surface-variant ui-caption">
          <span className="font-semibold text-on-surface">{fb.userName || "익명"}</span>
          <span>·</span>
          <span className="font-mono text-[11px]">{fb.userEmail}</span>
          <span>·</span>
          <span>
            {new Date(fb.createdAt).toLocaleString("ko-KR", {
              month: "numeric",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>

          {!isCompleted ? (
            <button
              type="button"
              onClick={() => onUpdateStatus(fb._id, "resolved", replyValue)}
              disabled={isUpdating}
              className="flex items-center gap-1 ml-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-[11px] font-semibold cursor-pointer transition-colors"
              title="해결 완료로 처리하고 완료 보관함으로 이동"
            >
              <Check size={12} />
              <span>해결 완료로 보관</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onUpdateStatus(fb._id, "in_progress", replyValue)}
              disabled={isUpdating}
              className="flex items-center gap-1 ml-1 px-2.5 py-1 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-primary border border-outline-variant text-[11px] font-semibold cursor-pointer transition-colors"
              title="다시 접수함으로 이동"
            >
              <Undo2 size={12} />
              <span>접수함으로 복원</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h3 className="ui-card-title text-on-surface font-semibold text-sm sm:text-base">
          {fb.title}
        </h3>
        {(fb.questionId || fb.type === "report") && (
          <button
            type="button"
            onClick={() => onEditQuestion(fb.questionId, fb)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-on-primary hover:opacity-90 text-xs font-semibold transition-opacity cursor-pointer shrink-0"
            title="신고된 문항 내용 및 정답 바로 수정하기"
          >
            <Edit3 size={13} />
            <span>수정하기</span>
          </button>
        )}
      </div>

      <p className="ui-body text-on-surface whitespace-pre-wrap bg-surface-container-low p-3.5 rounded-lg border border-outline-variant/60 leading-relaxed">
        {formatFeedbackBody(fb)}
      </p>

      <div className="pt-2 border-t border-outline-variant/60 space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <label className="ui-caption font-semibold text-on-surface flex items-center gap-1.5">
            <MessageSquareText size={13} className="text-primary" />
            <span>관리자 답변 및 상태 업데이트</span>
            {fb.repliedAt && (
              <span className="ui-caption font-normal text-on-surface-variant text-[11px]">
                (답변일:{" "}
                {new Date(fb.repliedAt).toLocaleString("ko-KR", {
                  month: "numeric",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
                )
              </span>
            )}
          </label>

          <div className="flex items-center gap-1">
            {(["pending", "in_progress", "resolved", "dismissed"] as const).map((st) => {
              const labels = {
                pending: "대기",
                in_progress: "처리중",
                resolved: "해결완료",
                dismissed: "제외",
              };
              const isActive = fb.status === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => onUpdateStatus(fb._id, st, replyValue)}
                  disabled={isUpdating}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? st === "resolved"
                        ? "bg-emerald-600 text-white"
                        : "bg-primary text-on-primary"
                      : "bg-surface-container text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high border border-outline-variant/60"
                  }`}
                >
                  {labels[st]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <input
            type="text"
            value={replyValue}
            onChange={(e) => onReplyChange(e.target.value)}
            placeholder="사용자에게 남길 답변 또는 내부 조치 메모를 입력하세요..."
            className="flex-1 bg-surface-container-low px-3.5 py-2 rounded-lg border border-outline-variant ui-caption text-on-surface focus:outline-hidden focus:border-primary"
          />

          {!isCompleted ? (
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onUpdateStatus(fb._id, "resolved", replyValue)}
                disabled={isUpdating}
                className="flex items-center justify-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                title="답변을 저장하고 완료 보관함으로 이동"
              >
                <Check size={13} />
                <span>답변 & 완료 보관</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateStatus(
                    fb._id,
                    fb.status === "pending" ? "in_progress" : fb.status,
                    replyValue
                  )
                }
                disabled={isUpdating}
                className="px-3 py-2 bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold rounded-lg border border-outline-variant transition-colors cursor-pointer"
                title="접수함에 유지하며 답변만 저장"
              >
                임시 저장
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onUpdateStatus(fb._id, fb.status, replyValue)}
              disabled={isUpdating}
              className="px-4 py-2 bg-primary hover:opacity-90 text-on-primary text-xs font-semibold rounded-lg transition-opacity cursor-pointer shrink-0"
            >
              답변 수정 저장
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
