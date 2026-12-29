"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CheckCheck,
  Edit2,
  FileText,
  Share2,
  Trash2,
} from "lucide-react";
import type { BacklogItem } from "@/lib/roadmapTypes";
import { Pagination } from "@/components/common/Pagination";
import { getPriorityBadge } from "../BacklogCard";
import type { BacklogContextTarget } from "../BacklogContextMenu";
import { STATUS_OPTIONS } from "./types";

interface BacklogListViewProps {
  items: BacklogItem[];
  onViewClick: (item: BacklogItem) => void;
  onChangeStatus: (id: string, status: BacklogItem["status"]) => void;
  onShareClick: (id: string) => void;
  onEditClick: (item: BacklogItem) => void;
  onDeleteClick: (id: string) => void;
  onPromoteClick: (item: BacklogItem) => void;
  onCompleteClick: (item: BacklogItem) => void;
  onOpenContextMenu: (e: React.MouseEvent, target: BacklogContextTarget) => void;
}

const PAGE_SIZE = 15;

export function BacklogListView({
  items,
  onViewClick,
  onChangeStatus,
  onShareClick,
  onEditClick,
  onDeleteClick,
  onPromoteClick,
  onCompleteClick,
  onOpenContextMenu,
}: BacklogListViewProps) {
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedItems = useMemo(
    () => items.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [items, safePage]
  );

  if (items.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-outline-variant bg-surface-container-lowest px-6 py-16 text-center text-sm text-on-surface-variant">
        표시할 백로그 항목이 없습니다.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="rounded-lg border border-outline-variant bg-surface-container-lowest overflow-hidden">
        <div className="hidden md:grid grid-cols-12 gap-3 px-4 py-2 bg-surface-container-low border-b border-outline-variant text-xs font-medium text-on-surface-variant">
          <div className="col-span-1">우선</div>
          <div className="col-span-5">제목</div>
          <div className="col-span-2">상태</div>
          <div className="col-span-1">담당</div>
          <div className="col-span-1">등록일</div>
          <div className="col-span-2 text-right">관리</div>
        </div>

        <div className="divide-y divide-outline-variant">
          {pagedItems.map((item) => {
            const badge = getPriorityBadge(item.priority);
            const hasDesc = Boolean(item.description && item.description.trim());
            return (
              <div
                key={item.id}
                onClick={() => onViewClick(item)}
                onContextMenu={(e) => onOpenContextMenu(e, { kind: "card", item })}
                className="group grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-3 px-4 py-2.5 items-center hover:bg-surface-container-low transition-colors cursor-pointer"
              >
                <div className="md:col-span-1 flex items-center gap-1.5">
                  <span
                    className={`px-1.5 py-0.5 rounded text-[11px] font-medium border leading-none shrink-0 ${badge.className}`}
                  >
                    {badge.text}
                  </span>
                </div>

                <div className="md:col-span-5 min-w-0 flex items-center gap-2">
                  <span className="text-sm font-medium text-on-surface group-hover:text-primary truncate transition-colors">
                    {item.title}
                  </span>
                  {hasDesc && (
                    <FileText size={12} className="text-on-surface-variant/70 shrink-0" />
                  )}
                  {item.isCardShared && (
                    <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[11px] shrink-0">
                      공유받음
                    </span>
                  )}
                  {item.tags.slice(0, 2).map((t) => (
                    <span
                      key={t}
                      className="hidden xl:inline px-1.5 py-0.5 rounded bg-surface-container text-on-surface-variant text-[11px] shrink-0"
                    >
                      #{t}
                    </span>
                  ))}
                </div>

                <div className="md:col-span-2" onClick={(e) => e.stopPropagation()}>
                  {item.status === "promoted" ? (
                    <Link
                      href={`/projects?id=${encodeURIComponent(item.id)}`}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-primary/10 text-primary text-xs font-medium hover:underline"
                    >
                      <span>로드맵</span>
                      <ArrowRight size={11} />
                    </Link>
                  ) : (
                    <select
                      value={item.status}
                      onChange={(e) =>
                        onChangeStatus(item.id, e.target.value as BacklogItem["status"])
                      }
                      aria-label={`${item.title} 상태 변경`}
                      className="px-2 py-1 rounded border border-outline-variant bg-surface-container-lowest text-xs text-on-surface focus:outline-none focus:border-primary cursor-pointer"
                    >
                      {STATUS_OPTIONS.filter((s) => s.id !== "promoted").map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="hidden md:block md:col-span-1 text-xs text-on-surface-variant truncate">
                  {item.assignee || "-"}
                </div>

                <div className="hidden md:block md:col-span-1 text-xs text-on-surface-variant tabular-nums">
                  {item.createdAt.slice(5)}
                </div>

                <div
                  className="md:col-span-2 flex items-center md:justify-end gap-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  {item.status !== "promoted" ? (
                    <button
                      type="button"
                      onClick={() => onPromoteClick(item)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium text-primary hover:bg-primary/10 cursor-pointer transition-colors"
                      title="프로젝트 로드맵으로 전환"
                    >
                      <Calendar size={12} />
                      <span>전환</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onCompleteClick(item)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs text-on-surface-variant hover:text-on-surface hover:bg-surface-container cursor-pointer transition-colors"
                      title="완료 처리"
                    >
                      <CheckCheck size={12} />
                      <span>종료</span>
                    </button>
                  )}

                  {!item.isCardShared && (
                    <button
                      type="button"
                      onClick={() => onShareClick(item.id)}
                      className="p-1.5 rounded text-on-surface-variant hover:text-primary hover:bg-surface-container cursor-pointer"
                      title="공유"
                      aria-label="공유"
                    >
                      <Share2 size={13} />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onEditClick(item)}
                    className="p-1.5 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container cursor-pointer"
                    title="수정"
                    aria-label="수정"
                  >
                    <Edit2 size={13} />
                  </button>
                  {!item.isCardShared && (
                    <button
                      type="button"
                      onClick={() => onDeleteClick(item.id)}
                      className="p-1.5 rounded text-on-surface-variant hover:text-error hover:bg-error/10 cursor-pointer"
                      title="삭제"
                      aria-label="삭제"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <Pagination
        currentPage={safePage}
        totalItems={items.length}
        pageSize={PAGE_SIZE}
        onPageChange={setCurrentPage}
      />
    </div>
  );
}
