"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CheckCheck,
  Edit2,
  Share2,
  Trash2,
  User,
  X,
} from "lucide-react";
import type { BacklogItem } from "@/lib/roadmapTypes";
import { getPriorityBadge } from "../../BacklogCard";
import { BACKLOG_COLUMNS } from "../types";

interface BacklogDetailModalProps {
  item: BacklogItem | null;
  onClose: () => void;
  onEdit: (item: BacklogItem) => void;
  onShare: (id: string) => void;
  onPromote: (item: BacklogItem) => void;
  onComplete: (item: BacklogItem) => void;
  onDelete: (id: string) => void;
}

export function BacklogDetailModal({
  item,
  onClose,
  onEdit,
  onShare,
  onPromote,
  onComplete,
  onDelete,
}: BacklogDetailModalProps) {
  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item, onClose]);

  if (!item) return null;

  const badge = getPriorityBadge(item.priority);
  const statusLabel =
    item.status === "completed"
      ? "완료됨"
      : BACKLOG_COLUMNS.find((c) => c.id === item.status)?.label || item.status;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[85vh] rounded-xl border border-outline-variant bg-surface-container-lowest p-5 shadow-md flex flex-col gap-4 text-on-surface"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-outline-variant pb-3 shrink-0">
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className={`px-2 py-0.5 rounded text-[11px] font-medium border ${badge.className}`}>
                {badge.text}
              </span>
              <span className="px-2 py-0.5 rounded bg-surface-container text-[11px] text-on-surface-variant font-medium">
                {statusLabel}
              </span>
              {item.isCardShared && (
                <span className="px-2 py-0.5 rounded bg-primary/10 text-primary text-[11px] font-medium">
                  공유받음
                </span>
              )}
              <span className="text-xs text-on-surface-variant tabular-nums">
                {item.createdAt}
              </span>
            </div>
            <h2 className="text-base font-semibold text-on-surface break-words leading-snug">
              {item.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1.5 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low cursor-pointer shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 min-h-[100px] pr-1">
          {item.description ? (
            <div className="rounded-lg bg-surface-container-low border border-outline-variant p-3.5 text-sm text-on-surface whitespace-pre-wrap leading-relaxed">
              {item.description}
            </div>
          ) : (
            <div className="rounded-lg bg-surface-container-low border border-dashed border-outline-variant p-6 text-center text-xs text-on-surface-variant">
              상세 내용이 없습니다.
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 text-xs text-on-surface-variant">
            {item.assignee && (
              <span className="inline-flex items-center gap-1">
                <User size={12} />
                {item.assignee}
              </span>
            )}
            {item.startDate && item.endDate && (
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Calendar size={12} />
                {item.startDate} – {item.endDate}
              </span>
            )}
          </div>

          {Array.isArray(item.tags) && item.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {item.tags.map((t) => (
                <span
                  key={t}
                  className="px-2 py-0.5 rounded bg-surface-container text-on-surface-variant text-xs"
                >
                  #{t}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 pt-3 border-t border-outline-variant shrink-0 flex-wrap">
          <div className="flex items-center gap-1.5">
            {item.status !== "promoted" && item.status !== "completed" ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onPromote(item);
                }}
                className="ui-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary/10 hover:bg-primary/20 text-primary cursor-pointer"
              >
                <Calendar size={13} />
                <span>프로젝트로 전환</span>
              </button>
            ) : item.status === "promoted" ? (
              <>
                <Link
                  href={`/projects?id=${encodeURIComponent(item.id)}`}
                  className="ui-button inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-primary/10 hover:bg-primary/20 text-primary"
                >
                  <span>로드맵 열기</span>
                  <ArrowRight size={13} />
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onComplete(item);
                  }}
                  className="ui-button inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface cursor-pointer"
                >
                  <CheckCheck size={13} />
                  <span>종료</span>
                </button>
              </>
            ) : null}
          </div>

          <div className="flex items-center gap-1.5">
            {!item.isCardShared && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onShare(item.id);
                }}
                className="p-2 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface-variant hover:text-primary cursor-pointer"
                title="이메일 공유"
                aria-label="이메일 공유"
              >
                <Share2 size={14} />
              </button>
            )}
            {!item.isCardShared && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onDelete(item.id);
                }}
                className="p-2 rounded-md border border-outline-variant bg-surface-container-low hover:bg-error/10 text-on-surface-variant hover:text-error cursor-pointer"
                title="삭제"
                aria-label="삭제"
              >
                <Trash2 size={14} />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(item);
              }}
              className="ui-button inline-flex items-center gap-1 px-3.5 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer"
            >
              <Edit2 size={13} />
              <span>수정</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
