"use client";

import React, { useMemo, useState } from "react";
import { Plus, Search, Trash2, Users, X } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Pagination } from "@/components/common/Pagination";
import type { CanvasRoom, RoomScopeFilter } from "./types";

interface CanvasRoomGalleryProps {
  totalRoomCount: number;
  filteredRooms: CanvasRoom[];
  categories: string[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  roomScopeFilter: RoomScopeFilter;
  onChangeScopeFilter: (scope: RoomScopeFilter) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onOpenCreateModal: () => void;
  onOpenRoom: (roomId: string) => void;
  onDeleteRoom: (e: React.MouseEvent, roomId: string) => void;
}

const SCOPE_TABS: ReadonlyArray<{ id: RoomScopeFilter; label: string }> = [
  { id: "all", label: "전체" },
  { id: "mine", label: "내 회의실" },
  { id: "shared", label: "공유됨" },
];

const PAGE_SIZE = 10;

function CanvasThumbnail() {
  return (
    <div
      aria-hidden="true"
      className="w-16 h-11 rounded-md border border-outline-variant bg-surface-container-low p-1.5 grid grid-cols-3 gap-1 shrink-0"
    >
      <div className="rounded-[2px] bg-amber-300/60 dark:bg-amber-400/35 col-span-1 row-span-2" />
      <div className="rounded-[2px] bg-primary/30 col-span-2" />
      <div className="rounded-[2px] bg-emerald-400/40 dark:bg-emerald-400/30 col-span-1" />
      <div className="rounded-[2px] bg-outline-variant/60 col-span-1" />
    </div>
  );
}

export function CanvasRoomGallery({
  totalRoomCount,
  filteredRooms,
  categories,
  selectedCategory,
  onSelectCategory,
  roomScopeFilter,
  onChangeScopeFilter,
  searchQuery,
  onSearchChange,
  onOpenCreateModal,
  onOpenRoom,
  onDeleteRoom,
}: CanvasRoomGalleryProps) {
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(filteredRooms.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedRooms = useMemo(
    () => filteredRooms.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredRooms, safePage]
  );

  const handleScope = (scope: RoomScopeFilter) => {
    onChangeScopeFilter(scope);
    setCurrentPage(1);
  };

  const handleCategory = (cat: string) => {
    onSelectCategory(cat);
    setCurrentPage(1);
  };

  const handleSearch = (q: string) => {
    onSearchChange(q);
    setCurrentPage(1);
  };

  return (
    <div className="w-full space-y-4 pb-12 select-none">
      <PageHeader
        title="아이디어 캔버스"
        badge={`${totalRoomCount}개`}
        actions={
          <>
            <div className="relative w-44 sm:w-56 shrink-0">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
              />
              <input
                type="text"
                placeholder="회의실 검색"
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                aria-label="회의실 이름 검색"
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
              onClick={onOpenCreateModal}
              className="ui-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 transition-opacity cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Plus size={14} />
              <span>새 회의실</span>
            </button>
          </>
        }
      />

      {/* 탭 & 카테고리 필터 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-outline-variant">
        <div className="flex items-center gap-4 overflow-x-auto no-scrollbar scrollbar-none shrink-0">
          {SCOPE_TABS.map((tab) => {
            const active = roomScopeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleScope(tab.id)}
                className={`pb-2.5 text-xs font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? "border-primary text-primary"
                    : "border-transparent text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar scrollbar-none pb-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => handleCategory(cat)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? "bg-primary/10 text-primary"
                  : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {filteredRooms.length === 0 ? (
        <div className="rounded-lg border border-dashed border-outline-variant bg-surface-container-lowest px-6 py-16 text-center space-y-2">
          <p className="text-sm font-medium text-on-surface">
            {searchQuery.trim() ? "검색 결과가 없습니다." : "개설된 회의실이 없습니다."}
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
              onClick={onOpenCreateModal}
              className="ui-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer"
            >
              <Plus size={14} />
              <span>첫 회의실 만들기</span>
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-lg border border-outline-variant bg-surface-container-lowest divide-y divide-outline-variant overflow-hidden">
          {pagedRooms.map((room) => {
            const canDelete = room.isOwner !== false;
            return (
              <div
                key={room.roomId}
                onClick={() => onOpenRoom(room.roomId)}
                className="group flex items-center gap-3.5 px-4 py-3 hover:bg-surface-container-low transition-colors cursor-pointer"
              >
                <CanvasThumbnail />

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 min-w-0 flex-wrap">
                    <h3 className="text-sm font-medium text-on-surface group-hover:text-primary truncate transition-colors">
                      {room.title}
                    </h3>
                    <span className="px-1.5 py-0.5 rounded bg-surface-container text-[11px] text-on-surface-variant shrink-0">
                      {room.category}
                    </span>
                    {room.isOwner === false ? (
                      <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[11px] shrink-0">
                        공유 · {room.collabRole === "viewer" ? "읽기" : "편집"}
                      </span>
                    ) : room.isShared ? (
                      <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[11px] tabular-nums shrink-0">
                        협업 {room.memberCount || 2}명
                      </span>
                    ) : null}
                  </div>
                  <p className="text-xs text-on-surface-variant truncate mt-0.5">
                    {room.description || "설명 없음"}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="hidden sm:inline-flex items-center gap-1 text-xs text-on-surface-variant">
                    <Users size={12} />
                    {room.creatorName || "팀원"}
                  </span>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={(e) => onDeleteRoom(e, room.roomId)}
                      className="p-1.5 rounded-md text-on-surface-variant hover:text-error hover:bg-error/10 transition-colors cursor-pointer"
                      title="회의실 삭제"
                      aria-label="회의실 삭제"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Pagination
        currentPage={safePage}
        totalItems={filteredRooms.length}
        pageSize={PAGE_SIZE}
        onPageChange={setCurrentPage}
      />
    </div>
  );
}
