"use client";

import { Plus, RefreshCw } from "lucide-react";

interface DatabaseHeaderProps {
  collectionsCount: number;
  totalAllDocuments: number;
  selectedCollectionTotal: number;
  isLoadingCollections: boolean;
  isLoadingDocs: boolean;
  onRefresh: () => void;
  onCreate: () => void;
}

export function DatabaseHeader({
  collectionsCount,
  totalAllDocuments,
  selectedCollectionTotal,
  isLoadingCollections,
  isLoadingDocs,
  onRefresh,
  onCreate,
}: DatabaseHeaderProps) {
  const isRefreshing = isLoadingCollections || isLoadingDocs;

  return (
    <div className="space-y-3 pb-4 border-b border-outline-variant">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <h2 className="ui-section-title text-on-surface">DB 관리</h2>
          <p className="ui-caption text-on-surface-variant">
            컬렉션별 문서를 조회하고 추가·수정·삭제합니다.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface ui-caption font-medium transition-colors cursor-pointer disabled:opacity-50"
            title="새로고침"
          >
            <RefreshCw size={13} className={isRefreshing ? "animate-spin text-primary" : ""} />
            <span>새로고침</span>
          </button>
          <button
            type="button"
            onClick={onCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 ui-button transition-opacity cursor-pointer"
          >
            <Plus size={14} />
            <span>새 문서</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-on-surface-variant tabular-nums">
        <span>
          컬렉션 <strong className="text-on-surface font-semibold">{isLoadingCollections ? "-" : `${collectionsCount}개`}</strong>
        </span>
        <span>
          전체 문서 <strong className="text-on-surface font-semibold">{isLoadingCollections ? "-" : `${totalAllDocuments.toLocaleString()}건`}</strong>
        </span>
        <span>
          현재 컬렉션 <strong className="text-primary font-semibold">{isLoadingDocs ? "-" : `${selectedCollectionTotal.toLocaleString()}건`}</strong>
        </span>
      </div>
    </div>
  );
}
