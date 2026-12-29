"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCheck,
  ChevronRight,
  Plus,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { BacklogItem } from "@/lib/roadmapTypes";
import { PageHeader } from "@/components/common/PageHeader";
import { Pagination } from "@/components/common/Pagination";
import { DEFAULT_BAR_COLOR, RoadmapContextTarget, RoadmapSummaryMeta } from "./types";
import { formatShortDate } from "./timelineUtils";

interface ProjectListViewProps {
  confirmedProjects: BacklogItem[];
  completedProjects: BacklogItem[];
  roadmapMetaMap: Record<string, RoadmapSummaryMeta>;
  sharedRoadmapIds: Set<string>;
  isLoading: boolean;
  onSelectProject: (projectId: string) => void;
  onOpenCreateModal: () => void;
  onCompleteProject: (proj: BacklogItem) => void;
  onRestoreProject: (proj: BacklogItem) => void;
  onOpenContextMenu: (e: React.MouseEvent, target: RoadmapContextTarget) => void;
}

const PAGE_SIZE = 10;

export function ProjectListView({
  confirmedProjects,
  completedProjects,
  roadmapMetaMap,
  sharedRoadmapIds,
  isLoading,
  onSelectProject,
  onOpenCreateModal,
  onCompleteProject,
  onRestoreProject,
  onOpenContextMenu,
}: ProjectListViewProps) {
  const [activeTab, setActiveTab] = useState<"active" | "completed">("active");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const sourceList = activeTab === "active" ? confirmedProjects : completedProjects;

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sourceList;
    return sourceList.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [sourceList, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedList = useMemo(
    () => filteredList.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredList, safePage]
  );

  const handleTabChange = (tab: "active" | "completed") => {
    setActiveTab(tab);
    setCurrentPage(1);
  };

  const handleSearch = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  return (
    <div className="w-full space-y-4 pb-12 text-on-surface">
      <PageHeader
        title="프로젝트"
        badge={`${sourceList.length}개`}
        actions={
          <>
            <div className="relative w-44 sm:w-56 shrink-0">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="프로젝트 검색"
                aria-label="프로젝트 검색"
                className="w-full bg-surface-container-lowest border border-outline-variant rounded-md pl-8 pr-7 py-1.5 text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => handleSearch("")}
                  aria-label="검색어 지우기"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface cursor-pointer"
                >
                  <X size={12} />
                </button>
              )}
            </div>
            <Link
              href="/ideas"
              className="ui-button px-3 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface shrink-0 whitespace-nowrap"
            >
              백로그
            </Link>
            <button
              type="button"
              onClick={onOpenCreateModal}
              className="ui-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Plus size={14} />
              <span>새 프로젝트</span>
            </button>
          </>
        }
      />

      {/* 진행 중 / 완료됨 탭 */}
      <div className="flex items-center gap-4 border-b border-outline-variant">
        <button
          type="button"
          onClick={() => handleTabChange("active")}
          className={`pb-2.5 text-xs sm:text-sm border-b-2 -mb-px transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
            activeTab === "active"
              ? "border-primary text-primary font-semibold"
              : "border-transparent text-on-surface-variant hover:text-on-surface"
          }`}
        >
          <span>진행 중</span>
          <span className="text-[11px] tabular-nums opacity-75">{confirmedProjects.length}</span>
        </button>

        <button
          type="button"
          onClick={() => handleTabChange("completed")}
          className={`pb-2.5 text-xs sm:text-sm border-b-2 -mb-px transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
            activeTab === "completed"
              ? "border-primary text-primary font-semibold"
              : "border-transparent text-on-surface-variant hover:text-on-surface"
          }`}
        >
          <span>완료됨</span>
          <span className="text-[11px] tabular-nums opacity-75">{completedProjects.length}</span>
        </button>
      </div>

      {/* 목록 */}
      {isLoading ? (
        <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-12 text-center text-xs text-on-surface-variant">
          프로젝트 목록을 불러오는 중...
        </div>
      ) : filteredList.length === 0 ? (
        <div className="rounded-lg border border-dashed border-outline-variant bg-surface-container-lowest px-6 py-16 text-center space-y-3">
          <p className="text-sm font-medium text-on-surface">
            {searchQuery.trim()
              ? "검색 결과가 없습니다."
              : activeTab === "active"
              ? "진행 중인 프로젝트가 없습니다."
              : "완료된 프로젝트가 없습니다."}
          </p>
          {searchQuery.trim() ? (
            <button
              type="button"
              onClick={() => handleSearch("")}
              className="ui-button px-3 py-1.5 rounded-md border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low cursor-pointer"
            >
              검색 초기화
            </button>
          ) : activeTab === "active" ? (
            <button
              type="button"
              onClick={onOpenCreateModal}
              className="ui-button inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer"
            >
              <Plus size={14} />
              <span>첫 프로젝트 만들기</span>
            </button>
          ) : null}
        </div>
      ) : (
        <div className="rounded-lg border border-outline-variant bg-surface-container-lowest divide-y divide-outline-variant overflow-hidden">
          {pagedList.map((proj) => {
            const meta = roadmapMetaMap[proj.id];
            const barColor = proj.color || DEFAULT_BAR_COLOR;
            const startDate = meta?.startDate || proj.startDate;
            const endDate = meta?.endDate || proj.endDate;
            const periodLabel =
              startDate && endDate
                ? `${formatShortDate(startDate)} – ${formatShortDate(endDate)}`
                : "기간 미지정";
            const itemCount = meta?.itemCount ?? 0;
            const isShared = sharedRoadmapIds.has(proj.id);

            return (
              <div
                key={proj.id}
                onClick={() => onSelectProject(proj.id)}
                onContextMenu={(e) => onOpenContextMenu(e, { kind: "project", project: proj })}
                className="group flex items-center gap-3.5 px-4 py-3.5 hover:bg-surface-container-low transition-colors cursor-pointer"
              >
                <span
                  aria-hidden="true"
                  className="w-1 h-9 rounded-full shrink-0"
                  style={{ backgroundColor: barColor }}
                />

                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-2 min-w-0 flex-wrap">
                    <h3 className="text-sm font-medium text-on-surface group-hover:text-primary truncate transition-colors">
                      {proj.title}
                    </h3>
                    {isShared && (
                      <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[11px] shrink-0">
                        공유받음
                      </span>
                    )}
                    <span className="px-1.5 py-0.5 rounded bg-surface-container text-on-surface-variant text-[11px] tabular-nums shrink-0">
                      일정 {itemCount}개
                    </span>
                  </div>
                  {proj.description && (
                    <p className="text-xs text-on-surface-variant truncate">{proj.description}</p>
                  )}
                </div>

                <div
                  className="flex items-center gap-2.5 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="hidden md:inline text-xs text-on-surface-variant tabular-nums">
                    {activeTab === "completed" && proj.completedAt
                      ? `완료 ${formatShortDate(proj.completedAt)}`
                      : periodLabel}
                  </span>

                  {activeTab === "active" ? (
                    <button
                      type="button"
                      onClick={() => onCompleteProject(proj)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container text-xs text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
                      title="완료 보관함으로 이동"
                    >
                      <CheckCheck size={13} />
                      <span className="hidden sm:inline">완료</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onRestoreProject(proj)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container text-xs text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
                      title="진행 중으로 복원"
                    >
                      <RotateCcw size={13} />
                      <span className="hidden sm:inline">복원</span>
                    </button>
                  )}

                  <ChevronRight
                    size={14}
                    onClick={() => onSelectProject(proj.id)}
                    className="text-on-surface-variant/60 group-hover:text-primary transition-colors cursor-pointer hidden sm:block"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Pagination
        currentPage={safePage}
        totalItems={filteredList.length}
        pageSize={PAGE_SIZE}
        onPageChange={setCurrentPage}
      />
    </div>
  );
}
