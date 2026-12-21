"use client";

import React from "react";
import { Calendar, Network, Plus, Search, Trash2 } from "lucide-react";
import { MindmapItem } from "./types";

interface MindmapGalleryProps {
  mindmaps: MindmapItem[];
  searchQuery: string;
  onChangeSearchQuery: (value: string) => void;
  onOpenCreateModal: () => void;
  onSelectMindmap: (item: MindmapItem) => void;
  onDeleteMindmap: (e: React.MouseEvent, mapId: string) => void;
}

export function MindmapGallery({
  mindmaps,
  searchQuery,
  onChangeSearchQuery,
  onOpenCreateModal,
  onSelectMindmap,
  onDeleteMindmap,
}: MindmapGalleryProps) {
  const loweredQuery = searchQuery.toLowerCase();
  const filteredMindmaps = mindmaps.filter(
    (m) =>
      m.title.toLowerCase().includes(loweredQuery) ||
      (m.rootNode && m.rootNode.toLowerCase().includes(loweredQuery)) ||
      (m.branches && m.branches.some((b) => b.toLowerCase().includes(loweredQuery)))
  );

  return (
    <div className="w-full space-y-6 pb-12 animate-fade-in select-none">
      {/* 상단 헤더 */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-outline-variant pb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
            <Network className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="ui-page-title flex items-center gap-2">
              마인드맵 갤러리
              <span className="ui-badge px-2 py-0.5 rounded-full bg-primary/15 text-primary text-[11px] font-bold">
                {mindmaps.length}개 마인드맵
              </span>
            </h1>
            <p className="ui-page-subtitle">
              생각의 구조를 2D 노드로 시각화할 마인드맵을 선택하거나 새로 개설하세요.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenCreateModal}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-90 transition-opacity cursor-pointer self-start sm:self-auto"
        >
          <Plus size={15} />
          <span>새 마인드맵 개설</span>
        </button>
      </div>

      {/* 검색창 */}
      <div className="flex justify-end">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none" />
          <input
            type="text"
            placeholder="마인드맵 제목 및 가지 검색..."
            value={searchQuery}
            onChange={(e) => onChangeSearchQuery(e.target.value)}
            className="w-full bg-surface-container-low border border-outline-variant rounded-xl pl-9 pr-3 py-2 text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-hidden focus:border-primary font-medium"
          />
        </div>
      </div>

      {/* 마인드맵 카드 그리드 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-5 w-full">
        {/* 새 마인드맵 개설 점선 카드 */}
        <div
          onClick={onOpenCreateModal}
          className="group min-h-[190px] border-2 border-dashed border-outline-variant hover:border-primary rounded-2xl p-6 flex flex-col items-center justify-center text-center gap-3 cursor-pointer transition-all hover:bg-surface-container-low/50"
        >
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center group-hover:scale-110 transition-transform">
            <Plus size={24} />
          </div>
          <div>
            <div className="font-bold text-sm text-on-surface group-hover:text-primary transition-colors">
              새 마인드맵 개설하기
            </div>
            <p className="ui-caption text-on-surface-variant mt-0.5">
              핵심 주제와 서브 브랜치를 자유롭게 확장할 새 맵 생성
            </p>
          </div>
        </div>

        {/* 마인드맵 카드들 */}
        {filteredMindmaps.map((item) => (
          <div
            key={item.id}
            onClick={() => onSelectMindmap(item)}
            className="group relative bg-surface-container-lowest border border-outline-variant hover:border-primary/60 rounded-2xl p-5 flex flex-col justify-between shadow-xs hover:shadow-sm transition-all cursor-pointer"
          >
            <div>
              <div className="flex items-center justify-between pb-3">
                <span className="ui-badge px-2.5 py-1 rounded-lg bg-violet-500/10 text-violet-600 dark:text-violet-400 font-bold text-[11px] flex items-center gap-1">
                  <Network size={12} />
                  {item.nodeCount}개 노드
                </span>

                <button
                  type="button"
                  onClick={(e) => onDeleteMindmap(e, item.id)}
                  className="p-1.5 rounded-lg text-on-surface-variant hover:text-error hover:bg-surface-container transition-colors cursor-pointer"
                  title="마인드맵 삭제"
                >
                  <Trash2 size={13} />
                </button>
              </div>

              <h3 className="ui-card-title text-base font-bold text-on-surface group-hover:text-primary transition-colors mt-1">
                {item.title}
              </h3>
              <p className="ui-caption text-on-surface-variant mt-1">
                중심 주제: <strong className="text-on-surface font-semibold">{item.rootNode}</strong>
              </p>

              {/* 서브 브랜치 칩 프리뷰 */}
              {Array.isArray(item.branches) && item.branches.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {item.branches.slice(0, 3).map((branch, idx) => (
                    <span
                      key={idx}
                      className="text-[11px] px-2 py-0.5 rounded-md bg-surface-container text-on-surface-variant font-medium"
                    >
                      {branch}
                    </span>
                  ))}
                  {item.branches.length > 3 && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded text-on-surface-variant/70">
                      +{item.branches.length - 3}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-outline-variant/60 flex items-center justify-between mt-4">
              <span className="ui-caption text-on-surface-variant/80 flex items-center gap-1.5">
                <Calendar size={12} />
                {item.lastEdited}
              </span>

              <span className="text-xs font-bold text-primary group-hover:translate-x-1 transition-transform flex items-center gap-1">
                마인드맵 열기 →
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
