"use client";

import React from "react";
import { Plus, Search, FolderGit2, Archive } from "lucide-react";

interface BacklogFilterBarProps {
  allTags: string[];
  selectedTag: string | null;
  onSelectTag: (tag: string | null) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  completedCount: number;
  totalCount: number;
  onOpenArchive: () => void;
  onOpenCreateModal: () => void;
}

export function BacklogFilterBar({
  allTags,
  selectedTag,
  onSelectTag,
  searchQuery,
  onSearchChange,
  completedCount,
  totalCount,
  onOpenArchive,
  onOpenCreateModal,
}: BacklogFilterBarProps) {
  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 text-sm">
          <button
            type="button"
            onClick={() => onSelectTag(null)}
            className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
              selectedTag === null
                ? "bg-primary text-on-primary"
                : "bg-surface-container-lowest text-on-surface-variant hover:text-on-surface border border-outline-variant font-light"
            }`}
          >
            전체 태그
          </button>
          {allTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => onSelectTag(tag === selectedTag ? null : tag)}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer flex items-center gap-1 ${
                selectedTag === tag
                  ? "bg-primary text-on-primary"
                  : "bg-surface-container-lowest text-on-surface-variant hover:text-on-surface border border-outline-variant font-light"
              }`}
            >
              <span>#{tag}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-start">
          <button
            type="button"
            onClick={onOpenArchive}
            className="px-2.5 py-1.5 rounded-md font-medium text-sm transition-colors cursor-pointer flex items-center gap-1.5 border shrink-0 bg-surface-container-lowest text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low border-outline-variant"
            title="완료(종료)된 프로젝트 보관함 열기"
          >
            <Archive size={14} className="text-primary" />
            <span>끝난 보관함</span>
            <span className="px-1.5 py-0.2 rounded-full bg-surface-container text-primary text-xs font-mono font-bold">
              {completedCount}
            </span>
          </button>

          <div className="relative w-full sm:w-64">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="백로그 제목·설명 검색..."
              className="w-full pl-8 pr-3 py-1.5 bg-surface-container-lowest border border-outline-variant rounded-md text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary transition-all font-light"
            />
          </div>
        </div>
      </div>

      {totalCount === 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between p-4 rounded-lg bg-surface-container-lowest border border-dashed border-outline-variant gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <FolderGit2 size={18} />
            </div>
            <div>
              <p className="text-base font-semibold text-on-surface">
                등록된 백로그 아이템이 없습니다
              </p>
              <p className="text-sm text-on-surface-variant font-light">
                새 아이디어를 추가하고 검토 후 프로젝트 로드맵으로 연동해보세요.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenCreateModal}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer shadow-xs shrink-0"
          >
            <Plus size={14} />
            <span>아이디어 추가</span>
          </button>
        </div>
      )}
    </>
  );
}
