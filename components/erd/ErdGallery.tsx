"use client";

import React, { useMemo, useState } from "react";
import { Plus, Search, Trash2, X } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Pagination } from "@/components/common/Pagination";
import { ProjectSummary } from "./types";

interface ErdGalleryProps {
  projectsList: ProjectSummary[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelectProject: (id: string) => void;
  onOpenNewProjectModal: () => void;
  onDeleteProject: (id: string, title: string) => void;
}

const PAGE_SIZE = 10;

function ErdThumbnail() {
  return (
    <div
      aria-hidden="true"
      className="w-16 h-11 rounded-md border border-outline-variant bg-surface-container-low flex items-center justify-center shrink-0"
    >
      <svg width="52" height="36" viewBox="0 0 56 40" fill="none">
        <rect
          x="3"
          y="6"
          width="18"
          height="16"
          rx="2"
          className="fill-surface-container-lowest stroke-primary/70"
          strokeWidth="1.2"
        />
        <rect x="3" y="6" width="18" height="5" rx="1" className="fill-primary/25" />
        <path
          d="M21 14 H30 V26 H35"
          stroke="currentColor"
          strokeWidth="1.2"
          className="text-outline-variant"
        />
        <rect
          x="35"
          y="18"
          width="18"
          height="16"
          rx="2"
          className="fill-surface-container-lowest stroke-outline-variant"
          strokeWidth="1.2"
        />
        <rect x="35" y="18" width="18" height="5" rx="1" className="fill-primary/20" />
      </svg>
    </div>
  );
}

export function ErdGallery({
  projectsList,
  searchQuery,
  onSearchChange,
  onSelectProject,
  onOpenNewProjectModal,
  onDeleteProject,
}: ErdGalleryProps) {
  const [currentPage, setCurrentPage] = useState(1);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return projectsList;
    return projectsList.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        (p.description && p.description.toLowerCase().includes(q))
    );
  }, [projectsList, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredProjects.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedProjects = useMemo(
    () => filteredProjects.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredProjects, safePage]
  );

  const handleSearch = (value: string) => {
    onSearchChange(value);
    setCurrentPage(1);
  };

  return (
    <div className="w-full space-y-4 pb-12 select-none">
      <PageHeader
        title="ERD · 설계 명세서"
        badge={`${filteredProjects.length}개`}
        actions={
          <>
            <div className="relative w-44 sm:w-56 shrink-0">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
              />
              <input
                type="text"
                placeholder="프로젝트 검색"
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                aria-label="프로젝트 제목 및 설명 검색"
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
            <button
              type="button"
              onClick={onOpenNewProjectModal}
              className="ui-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 transition-opacity cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Plus size={14} />
              <span>새 프로젝트</span>
            </button>
          </>
        }
      />

      {filteredProjects.length === 0 ? (
        <div className="rounded-lg border border-dashed border-outline-variant bg-surface-container-lowest px-6 py-16 text-center space-y-2">
          <p className="text-sm font-medium text-on-surface">
            {searchQuery.trim() ? "검색 결과가 없습니다." : "등록된 설계 프로젝트가 없습니다."}
          </p>
          {searchQuery.trim() ? (
            <button
              type="button"
              onClick={() => handleSearch("")}
              className="ui-button px-3 py-1.5 rounded-md border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low cursor-pointer"
            >
              검색 초기화
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenNewProjectModal}
              className="ui-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer"
            >
              <Plus size={14} />
              <span>첫 프로젝트 만들기</span>
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-lg border border-outline-variant bg-surface-container-lowest divide-y divide-outline-variant overflow-hidden">
          {pagedProjects.map((p) => (
            <div
              key={p._id}
              onClick={() => onSelectProject(p._id)}
              className="group flex items-center gap-3.5 px-4 py-3 hover:bg-surface-container-low transition-colors cursor-pointer"
            >
              <ErdThumbnail />

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 min-w-0 flex-wrap">
                  <h3 className="text-sm font-medium text-on-surface group-hover:text-primary truncate transition-colors">
                    {p.title}
                  </h3>
                  <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[11px] font-medium tabular-nums shrink-0">
                    v{p.version}
                  </span>
                </div>
                <p className="text-xs text-on-surface-variant truncate mt-0.5">
                  {p.description || "설명 없음"}
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="hidden sm:inline text-xs text-on-surface-variant tabular-nums">
                  테이블 {p.tableCount}개
                </span>
                <span className="hidden lg:inline text-xs text-on-surface-variant tabular-nums">
                  리비전 {p.revisionCount}회
                </span>
                <span className="hidden md:inline text-xs text-on-surface-variant tabular-nums">
                  {new Date(p.updatedAt).toLocaleDateString("ko-KR")}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteProject(p._id, p.title);
                  }}
                  className="p-1.5 rounded-md text-on-surface-variant hover:text-error hover:bg-error/10 transition-colors cursor-pointer"
                  title="프로젝트 삭제"
                  aria-label="프로젝트 삭제"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Pagination
        currentPage={safePage}
        totalItems={filteredProjects.length}
        pageSize={PAGE_SIZE}
        onPageChange={setCurrentPage}
      />
    </div>
  );
}
