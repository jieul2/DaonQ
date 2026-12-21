"use client";

import { Database, Plus, RefreshCw } from "lucide-react";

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
    <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-5 sm:p-6 shadow-sm">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
              <Database size={22} />
            </div>
            <div>
              <h1 className="ui-page-title text-on-surface flex items-center gap-2">
                데이터베이스 (MongoDB) 스키마 관리
                <span className="ui-badge bg-primary/15 text-primary border border-primary/30 font-mono px-2 py-0.5 rounded-full">
                  Admin CRUD
                </span>
              </h1>
              <p className="ui-page-subtitle text-on-surface-variant">
                다온큐 플랫폼 전체 26+개 컬렉션의 스키마 문서 조회, 실시간 검색, 생성, 수정, 영구
                삭제 통합 콘솔
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="ui-button px-3.5 py-2 rounded-xl border border-outline-variant hover:bg-surface-container-high transition-colors text-on-surface flex items-center gap-2"
            title="새로고침"
          >
            <RefreshCw size={16} className={isRefreshing ? "animate-spin text-primary" : ""} />
            <span className="hidden sm:inline">새로고침</span>
          </button>
          <button
            type="button"
            onClick={onCreate}
            className="ui-button px-4 py-2 rounded-xl bg-primary text-on-primary hover:bg-primary/90 transition-all shadow-sm flex items-center gap-2 font-medium"
          >
            <Plus size={16} />
            <span>새 문서 등록</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-5 border-t border-outline-variant">
        <div className="bg-surface-container-low border border-outline-variant/60 rounded-xl p-3">
          <div className="ui-caption text-on-surface-variant">총 컬렉션 수</div>
          <div className="text-xl font-bold text-on-surface mt-0.5 tabular-nums">
            {isLoadingCollections ? "..." : `${collectionsCount}개`}
          </div>
        </div>
        <div className="bg-surface-container-low border border-outline-variant/60 rounded-xl p-3">
          <div className="ui-caption text-on-surface-variant">DB 전체 적재 문서</div>
          <div className="text-xl font-bold text-primary mt-0.5 tabular-nums">
            {isLoadingCollections ? "..." : `${totalAllDocuments.toLocaleString()}건`}
          </div>
        </div>
        <div className="bg-surface-container-low border border-outline-variant/60 rounded-xl p-3">
          <div className="ui-caption text-on-surface-variant">선택된 컬렉션 문서</div>
          <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 tabular-nums">
            {isLoadingDocs ? "..." : `${selectedCollectionTotal.toLocaleString()}건`}
          </div>
        </div>
        <div className="bg-surface-container-low border border-outline-variant/60 rounded-xl p-3">
          <div className="ui-caption text-on-surface-variant">감사 로그 연동</div>
          <div className="text-xl font-bold text-indigo-600 dark:text-indigo-400 mt-0.5 flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>withAudit 활성</span>
          </div>
        </div>
      </div>
    </div>
  );
}
