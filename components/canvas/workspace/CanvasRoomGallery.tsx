"use client";

import { Plus, Search, StickyNote, Trash2, Users } from "lucide-react";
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
  return (
    <div className="w-full space-y-6 pb-12 animate-fade-in select-none">
      {/* 상단 타이틀 */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-outline-variant pb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shadow-xs">
            <StickyNote className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="ui-page-title flex items-center gap-2">
              아이디어 캔버스 회의실
              <span className="ui-badge px-2 py-0.5 rounded-full bg-primary/15 text-primary text-[11px] font-bold">
                {totalRoomCount}개 보드
              </span>
            </h1>
            <p className="ui-page-subtitle">
              포스트잇과 회의 안건 카드로 자유롭게 생각을 펼칠 캔버스를 선택하세요.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenCreateModal}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold shadow-xs hover:opacity-90 transition-opacity cursor-pointer self-start sm:self-auto"
        >
          <Plus size={15} />
          <span>새 회의실 개설</span>
        </button>
      </div>

      {/* 카테고리 필터 & 소유/공유 탭 & 검색 */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
          <div className="flex items-center bg-surface-container-low p-0.5 rounded-xl border border-outline-variant mr-1 shrink-0">
            {SCOPE_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeScopeFilter(tab.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                  roomScopeFilter === tab.id
                    ? "bg-surface-container-lowest text-primary shadow-xs"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onSelectCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                selectedCategory === cat
                  ? "bg-primary text-on-primary shadow-xs font-bold"
                  : "bg-surface-container-low text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative min-w-[220px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none" />
          <input
            type="text"
            placeholder="회의실 이름 검색..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full bg-surface-container-low border border-outline-variant rounded-xl pl-9 pr-3 py-2 text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-hidden focus:border-primary font-medium"
          />
        </div>
      </div>

      {/* 캔버스 룸 카드 그리드 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-5 w-full">
        {/* 새 캔버스 개설 점선 카드 */}
        <div
          onClick={onOpenCreateModal}
          className="group min-h-[190px] border-2 border-dashed border-outline-variant hover:border-primary rounded-2xl p-6 flex flex-col items-center justify-center text-center gap-3 cursor-pointer transition-all hover:bg-surface-container-low/50"
        >
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center group-hover:scale-110 transition-transform">
            <Plus size={24} />
          </div>
          <div>
            <div className="font-bold text-sm text-on-surface group-hover:text-primary transition-colors">
              새 회의실 개설하기
            </div>
            <p className="ui-caption text-on-surface-variant mt-0.5">
              신규 브레인스토밍 또는 기획 회의실 생성
            </p>
          </div>
        </div>

        {/* 회의실 카드들 */}
        {filteredRooms.map((room) => {
          const canDelete = room.isOwner !== false;
          return (
            <div
              key={room.roomId}
              onClick={() => onOpenRoom(room.roomId)}
              className="group relative bg-surface-container-lowest border border-outline-variant hover:border-primary/60 rounded-2xl p-5 flex flex-col justify-between shadow-xs hover:shadow-md transition-all cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between pb-3 gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="ui-badge px-2.5 py-1 rounded-lg bg-primary/10 text-primary font-bold text-[11px]">
                      {room.category}
                    </span>
                    {room.isOwner === false ? (
                      <span className="ui-badge px-2 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-bold text-[10px]">
                        공유받음 · {room.collabRole === "viewer" ? "읽기" : "편집"}
                      </span>
                    ) : room.isShared ? (
                      <span className="ui-badge px-2 py-0.5 rounded-lg bg-surface-container text-primary font-semibold text-[10px]">
                        협업 {room.memberCount || 2}명
                      </span>
                    ) : null}
                  </div>

                  {canDelete && (
                    <button
                      type="button"
                      onClick={(e) => onDeleteRoom(e, room.roomId)}
                      className="p-1.5 rounded-lg text-on-surface-variant hover:text-error hover:bg-surface-container transition-colors cursor-pointer"
                      title="회의실 삭제"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>

                <h3 className="ui-card-title text-base font-bold text-on-surface group-hover:text-primary transition-colors mt-1">
                  {room.title}
                </h3>
                <p className="ui-body text-xs text-on-surface-variant mt-1.5 line-clamp-2 leading-relaxed">
                  {room.description || "포스트잇과 회의 안건 카드로 자유롭게 아이디어를 구성해보세요."}
                </p>
              </div>

              <div className="pt-4 border-t border-outline-variant/60 flex items-center justify-between mt-4">
                <span className="ui-caption text-on-surface-variant/80 flex items-center gap-1.5">
                  <Users size={12} />
                  {room.creatorName || "팀원"}
                </span>

                <span className="text-xs font-bold text-primary group-hover:translate-x-1 transition-transform flex items-center gap-1">
                  캔버스 입장하기 →
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
