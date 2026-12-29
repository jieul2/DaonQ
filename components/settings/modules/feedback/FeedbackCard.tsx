"use client";

import React, { useState } from "react";
import { Check, ChevronDown, ChevronUp, Edit3, Star, Undo2 } from "lucide-react";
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

const TYPE_LABELS: Record<FeedbackItem["type"], string> = {
  report: "문항 신고",
  bug: "버그",
  feature: "기능 제안",
  inquiry: "문의",
  feedback: "피드백",
};

const STATUS_BADGES: Record<FeedbackItem["status"], { label: string; color: string }> = {
  pending: {
    label: "대기",
    color: "text-amber-600 dark:text-amber-400 bg-amber-500/10",
  },
  in_progress: {
    label: "처리 중",
    color: "text-primary bg-primary/10",
  },
  resolved: {
    label: "해결",
    color: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10",
  },
  dismissed: {
    label: "제외",
    color: "text-on-surface-variant bg-surface-container",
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
  const [expanded, setExpanded] = useState(false);
  const statusBadge = STATUS_BADGES[fb.status];
  const isCompleted = fb.status === "resolved" || fb.status === "dismissed";

  return (
    <div className="transition-colors">
      {/* 컴팩트 목록 행 */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => setExpanded((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setExpanded((v) => !v);
          }
        }}
        className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-surface-container-low/60 cursor-pointer transition-colors"
      >
        <div className="flex items-center gap-2 min-w-0 flex-1 flex-wrap sm:flex-nowrap">
          <span className="px-1.5 py-0.5 rounded bg-surface-container text-on-surface-variant text-[11px] shrink-0">
            {TYPE_LABELS[fb.type] || "피드백"}
          </span>
          <span className={`px-1.5 py-0.5 rounded text-[11px] font-medium shrink-0 ${statusBadge.color}`}>
            {statusBadge.label}
          </span>
          <span className="text-sm font-medium text-on-surface truncate">{fb.title}</span>
          {typeof fb.rating === "number" && fb.rating > 0 && (
            <span className="inline-flex items-center gap-0.5 text-amber-500 text-[11px] tabular-nums shrink-0">
              <Star size={11} className="fill-amber-400" />
              {fb.rating}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 text-xs text-on-surface-variant shrink-0">
          <span className="truncate max-w-[100px]">{fb.userName || "익명"}</span>
          <span className="tabular-nums">
            {new Date(fb.createdAt).toLocaleDateString("ko-KR", {
              month: "2-digit",
              day: "2-digit",
            })}
          </span>
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </div>
      </div>

      {/* 펼친 상세 내용 + 답변 */}
      {expanded && (
        <div className="px-4 pb-4 pt-2 bg-surface-container-low/30 border-t border-outline-variant/50 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap text-xs text-on-surface-variant">
            <span>
              {fb.userName || "익명"} ({fb.userEmail}) ·{" "}
              {new Date(fb.createdAt).toLocaleString("ko-KR")}
            </span>
            <div className="flex items-center gap-1.5">
              {(fb.questionId || fb.type === "report") && (
                <button
                  type="button"
                  onClick={() => onEditQuestion(fb.questionId, fb)}
                  className="ui-button inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-primary/10 text-primary hover:bg-primary/20 cursor-pointer"
                >
                  <Edit3 size={12} />
                  <span>문항 수정</span>
                </button>
              )}
              {!isCompleted ? (
                <button
                  type="button"
                  onClick={() => onUpdateStatus(fb._id, "resolved", replyValue)}
                  disabled={isUpdating}
                  className="ui-button inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container text-on-surface cursor-pointer"
                >
                  <Check size={12} />
                  <span>해결 완료</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onUpdateStatus(fb._id, "in_progress", replyValue)}
                  disabled={isUpdating}
                  className="ui-button inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container text-on-surface cursor-pointer"
                >
                  <Undo2 size={12} />
                  <span>복원</span>
                </button>
              )}
            </div>
          </div>

          <p className="text-sm text-on-surface whitespace-pre-wrap leading-relaxed bg-surface-container-lowest border border-outline-variant rounded-md p-3">
            {formatFeedbackBody(fb)}
          </p>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <input
              type="text"
              value={replyValue}
              onChange={(e) => onReplyChange(e.target.value)}
              placeholder="답변 또는 조치 메모"
              className="flex-1 bg-surface-container-lowest px-3 py-1.5 rounded-md border border-outline-variant text-xs text-on-surface focus:outline-none focus:border-primary"
            />

            <div className="flex items-center gap-1 shrink-0">
              {(["pending", "in_progress", "resolved", "dismissed"] as const).map((st) => {
                const labels = {
                  pending: "대기",
                  in_progress: "처리 중",
                  resolved: "해결",
                  dismissed: "제외",
                };
                const active = fb.status === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onUpdateStatus(fb._id, st, replyValue)}
                    disabled={isUpdating}
                    className={`px-2 py-1 rounded text-[11px] font-medium cursor-pointer border transition-colors ${
                      active
                        ? "bg-primary/10 text-primary border-primary/40"
                        : "bg-surface-container-lowest text-on-surface-variant border-outline-variant hover:text-on-surface"
                    }`}
                  >
                    {labels[st]}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => onUpdateStatus(fb._id, fb.status, replyValue)}
                disabled={isUpdating}
                className="px-2.5 py-1 rounded bg-primary text-on-primary text-[11px] font-medium hover:opacity-90 cursor-pointer ml-1"
              >
                저장
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
