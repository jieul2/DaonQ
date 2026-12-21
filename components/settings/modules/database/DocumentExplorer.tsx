"use client";

import {
  ChevronLeft,
  ChevronRight,
  Code,
  Database,
  Loader2,
  RefreshCw,
  Search,
  Table as TableIcon,
  X,
} from "lucide-react";
import { DocumentCardView } from "./DocumentCardView";
import { DocumentTableView } from "./DocumentTableView";
import {
  CATEGORY_NAMES,
  type CollectionMetadata,
  type DatabaseDocument,
  type ViewMode,
} from "./types";

interface DocumentExplorerProps {
  selectedCollection: string;
  currentMeta: CollectionMetadata;
  documents: DatabaseDocument[];
  displayColumns: string[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
  pageSize: number;
  docSearchQuery: string;
  viewMode: ViewMode;
  isLoadingDocs: boolean;
  onViewModeChange: (mode: ViewMode) => void;
  onPageSizeChange: (size: number) => void;
  onDocSearchChange: (value: string) => void;
  onPageChange: (page: number) => void;
  onRefreshDocs: () => void;
  onCreateDoc: () => void;
  onCopy: (text: string, label?: string) => void;
  onInspect: (doc: DatabaseDocument) => void;
  onEdit: (doc: DatabaseDocument) => void;
  onDelete: (doc: DatabaseDocument) => void;
}

export function DocumentExplorer({
  selectedCollection,
  currentMeta,
  documents,
  displayColumns,
  totalCount,
  currentPage,
  totalPages,
  pageSize,
  docSearchQuery,
  viewMode,
  isLoadingDocs,
  onViewModeChange,
  onPageSizeChange,
  onDocSearchChange,
  onPageChange,
  onRefreshDocs,
  onCreateDoc,
  onCopy,
  onInspect,
  onEdit,
  onDelete,
}: DocumentExplorerProps) {
  const CurrentIcon = currentMeta.icon;
  const startIndex = totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endIndex = Math.min(currentPage * pageSize, totalCount);

  return (
    <div className="lg:col-span-8 bg-surface-container-lowest border border-outline-variant rounded-2xl p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-outline-variant">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
            <CurrentIcon size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="ui-section-title text-on-surface font-bold">{currentMeta.label}</h2>
              <span className="ui-badge bg-surface-container-high font-mono text-on-surface-variant px-2 py-0.5 rounded">
                {selectedCollection}
              </span>
              <span className="ui-badge bg-primary/15 text-primary border border-primary/30 px-2 py-0.5 rounded">
                {CATEGORY_NAMES[currentMeta.category]}
              </span>
            </div>
            <p className="ui-caption text-on-surface-variant mt-0.5">{currentMeta.description}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <div className="flex items-center bg-surface-container-low border border-outline-variant rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => onViewModeChange("table")}
              className={`p-1.5 rounded-md transition-all ${
                viewMode === "table"
                  ? "bg-surface-container-lowest text-primary shadow-xs"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
              title="테이블 뷰"
            >
              <TableIcon size={16} />
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange("card")}
              className={`p-1.5 rounded-md transition-all ${
                viewMode === "card"
                  ? "bg-surface-container-lowest text-primary shadow-xs"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
              title="카드/JSON 뷰"
            >
              <Code size={16} />
            </button>
          </div>

          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="text-xs bg-surface-container-low border border-outline-variant text-on-surface rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-primary"
          >
            <option value={10}>10건씩</option>
            <option value={20}>20건씩</option>
            <option value={50}>50건씩</option>
          </select>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
          />
          <input
            type="text"
            value={docSearchQuery}
            onChange={(e) => onDocSearchChange(e.target.value)}
            placeholder="ID, 제목, 작성자, 이메일, 본문 키워드로 문서 검색..."
            className="w-full pl-9 pr-8 py-2 text-sm rounded-xl bg-surface-container-low border border-outline-variant focus:outline-none focus:ring-2 focus:ring-primary text-on-surface placeholder:text-on-surface-variant/60"
          />
          {docSearchQuery && (
            <button
              type="button"
              onClick={() => onDocSearchChange("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onRefreshDocs}
          className="ui-button px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant hover:bg-surface-container-high transition-colors text-on-surface flex items-center gap-1.5 shrink-0"
          title="검색 새로고침"
        >
          <RefreshCw size={14} className={isLoadingDocs ? "animate-spin text-primary" : ""} />
          <span className="hidden sm:inline">조회</span>
        </button>
      </div>

      {isLoadingDocs ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-on-surface-variant">
          <Loader2 size={28} className="animate-spin text-primary" />
          <span className="ui-caption">선택된 컬렉션 문서를 조회 중입니다...</span>
        </div>
      ) : documents.length === 0 ? (
        <div className="py-16 text-center border border-dashed border-outline-variant rounded-2xl space-y-3">
          <div className="w-12 h-12 rounded-full bg-surface-container-high mx-auto flex items-center justify-center text-on-surface-variant">
            <Database size={24} />
          </div>
          <div className="space-y-1">
            <h3 className="ui-card-title text-on-surface">등록된 문서가 없습니다</h3>
            <p className="ui-caption text-on-surface-variant">
              {docSearchQuery
                ? "검색 조건과 일치하는 문서가 없습니다."
                : "새 문서 등록 버튼을 눌러 이 컬렉션에 첫 데이터를 추가해 보세요."}
            </p>
          </div>
          <button
            type="button"
            onClick={onCreateDoc}
            className="ui-button px-4 py-2 rounded-xl bg-primary text-on-primary hover:bg-primary/90 transition-all text-xs font-semibold"
          >
            + 새 문서 등록하기
          </button>
        </div>
      ) : viewMode === "table" ? (
        <DocumentTableView
          documents={documents}
          displayColumns={displayColumns}
          onCopy={onCopy}
          onInspect={onInspect}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ) : (
        <DocumentCardView
          documents={documents}
          onCopy={onCopy}
          onInspect={onInspect}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      )}

      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-outline-variant">
        <div className="ui-caption text-on-surface-variant">
          총 <span className="font-semibold text-on-surface">{totalCount.toLocaleString()}</span>건
          중{" "}
          <span className="font-mono">
            {startIndex} - {endIndex}
          </span>
          건 표시
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            disabled={currentPage <= 1 || isLoadingDocs}
            className="p-1.5 rounded-lg border border-outline-variant hover:bg-surface-container-high disabled:opacity-30 disabled:pointer-events-none text-on-surface"
          >
            <ChevronLeft size={16} />
          </button>

          <span className="ui-caption font-mono text-on-surface px-2">
            {currentPage} / {totalPages}
          </span>

          <button
            type="button"
            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage >= totalPages || isLoadingDocs}
            className="p-1.5 rounded-lg border border-outline-variant hover:bg-surface-container-high disabled:opacity-30 disabled:pointer-events-none text-on-surface"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
