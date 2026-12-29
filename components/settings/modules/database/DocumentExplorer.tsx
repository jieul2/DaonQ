"use client";

import {
  ChevronLeft,
  ChevronRight,
  Code,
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
  const startIndex = totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endIndex = Math.min(currentPage * pageSize, totalCount);

  return (
    <div className="lg:col-span-8 space-y-4 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-outline-variant">
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="ui-section-title text-on-surface">{currentMeta.label}</h3>
            <span className="ui-badge font-mono text-on-surface-variant bg-surface-container-low border border-outline-variant px-1.5 py-0.5 rounded">
              {selectedCollection}
            </span>
            <span className="ui-caption text-on-surface-variant">
              {CATEGORY_NAMES[currentMeta.category]}
            </span>
          </div>
          <p className="ui-caption text-on-surface-variant">{currentMeta.description}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center border border-outline-variant rounded-md overflow-hidden">
            <button
              type="button"
              onClick={() => onViewModeChange("table")}
              className={`p-1.5 transition-colors cursor-pointer ${
                viewMode === "table"
                  ? "bg-primary text-on-primary"
                  : "bg-surface-container-lowest text-on-surface-variant hover:text-on-surface"
              }`}
              title="테이블 보기"
              aria-label="테이블 보기"
            >
              <TableIcon size={14} />
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange("card")}
              className={`p-1.5 transition-colors cursor-pointer border-l border-outline-variant ${
                viewMode === "card"
                  ? "bg-primary text-on-primary"
                  : "bg-surface-container-lowest text-on-surface-variant hover:text-on-surface"
              }`}
              title="JSON 보기"
              aria-label="JSON 보기"
            >
              <Code size={14} />
            </button>
          </div>

          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            aria-label="페이지당 표시 건수"
            className="text-xs bg-surface-container-lowest border border-outline-variant text-on-surface rounded-md px-2 py-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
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
            size={14}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
          />
          <input
            type="text"
            value={docSearchQuery}
            onChange={(e) => onDocSearchChange(e.target.value)}
            placeholder="ID, 제목, 작성자, 이메일, 내용 검색..."
            className="w-full pl-8 pr-7 py-1.5 text-xs rounded-md bg-surface-container-lowest border border-outline-variant focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 text-on-surface placeholder:text-on-surface-variant"
          />
          {docSearchQuery && (
            <button
              type="button"
              onClick={() => onDocSearchChange("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface cursor-pointer"
              aria-label="검색어 지우기"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onRefreshDocs}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-container-lowest border border-outline-variant hover:bg-surface-container-low transition-colors text-on-surface text-xs font-medium shrink-0 cursor-pointer"
          title="새로고침"
        >
          <RefreshCw size={13} className={isLoadingDocs ? "animate-spin text-primary" : ""} />
          <span>조회</span>
        </button>
      </div>

      {isLoadingDocs ? (
        <div className="py-16 flex flex-col items-center justify-center gap-2 text-on-surface-variant border-y border-outline-variant">
          <Loader2 size={22} className="animate-spin text-primary" />
          <span className="ui-caption">문서를 불러오는 중...</span>
        </div>
      ) : documents.length === 0 ? (
        <div className="py-14 text-center border-y border-outline-variant space-y-2.5">
          <p className="ui-card-title text-on-surface">등록된 문서가 없습니다</p>
          <p className="ui-caption text-on-surface-variant">
            {docSearchQuery
              ? "검색 조건과 일치하는 문서가 없습니다."
              : "새 문서 버튼을 눌러 첫 데이터를 추가해 보세요."}
          </p>
          <button
            type="button"
            onClick={onCreateDoc}
            className="ui-button px-3.5 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 text-xs cursor-pointer"
          >
            새 문서 등록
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

      <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-2">
        <div className="ui-caption text-on-surface-variant tabular-nums">
          총 <strong className="font-semibold text-on-surface">{totalCount.toLocaleString()}</strong>건
          중 {startIndex}–{endIndex}건
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            disabled={currentPage <= 1 || isLoadingDocs}
            className="p-1.5 rounded-md border border-outline-variant hover:bg-surface-container-low disabled:opacity-30 disabled:pointer-events-none text-on-surface cursor-pointer"
            aria-label="이전 페이지"
          >
            <ChevronLeft size={14} />
          </button>

          <span className="ui-caption tabular-nums text-on-surface px-2">
            {currentPage} / {totalPages}
          </span>

          <button
            type="button"
            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage >= totalPages || isLoadingDocs}
            className="p-1.5 rounded-md border border-outline-variant hover:bg-surface-container-low disabled:opacity-30 disabled:pointer-events-none text-on-surface cursor-pointer"
            aria-label="다음 페이지"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
