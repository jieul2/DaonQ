"use client";

import React from "react";
import { ArrowLeft, Save, BookOpen, RotateCcw, Copy, Download, Share2 } from "lucide-react";
import { SaveStatusIndicator, type SaveStatus } from "@/components/common/SaveStatusIndicator";

interface MarkdownStudioHeaderProps {
  docTitle: string;
  saveStatus: SaveStatus;
  savedAt: string;
  showDocs: boolean;
  canShare?: boolean;
  canEdit?: boolean;
  isSharedWithMe?: boolean;
  onBackToList: () => void;
  onTitleChange: (nextTitle: string) => void;
  onSave: () => void;
  onToggleDocs: () => void;
  onReset: () => void;
  onCopy: () => void;
  onDownload: () => void;
  onShare?: () => void;
  onClone?: () => void;
}

export function MarkdownStudioHeader({
  docTitle,
  saveStatus,
  savedAt,
  showDocs,
  canShare = false,
  canEdit = true,
  isSharedWithMe = false,
  onBackToList,
  onTitleChange,
  onSave,
  onToggleDocs,
  onReset,
  onCopy,
  onDownload,
  onShare,
  onClone,
}: MarkdownStudioHeaderProps) {
  return (
    <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-3 border-b border-outline-variant">
      <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
        <button
          type="button"
          onClick={onBackToList}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-container hover:bg-surface-container-high border border-outline-variant text-xs font-semibold text-on-surface cursor-pointer shrink-0"
        >
          <ArrowLeft size={14} className="text-primary" />
          <span>목록</span>
        </button>

        <div className="min-w-0 flex-1 space-y-0.5">
          <input
            type="text"
            value={docTitle}
            onChange={(e) => onTitleChange(e.target.value)}
            aria-label="문서 제목"
            placeholder="문서 제목 입력"
            className="ui-page-title w-full max-w-md bg-transparent text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 border-b border-transparent focus:border-primary"
          />
          <p className="ui-page-subtitle text-xs text-on-surface-variant break-keep">
            내 계정에 자동 저장됩니다. (Ctrl+S 즉시 저장)
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar scrollbar-none flex-nowrap py-1 max-w-full xl:shrink-0">
        <SaveStatusIndicator status={saveStatus} savedAt={savedAt} />

        {canShare && onShare && (
          <button
            type="button"
            onClick={onShare}
            className="ui-button px-3 py-1.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Share2 size={14} className="text-primary" />
            <span>공유</span>
          </button>
        )}

        {isSharedWithMe && onClone && (
          <button
            type="button"
            onClick={onClone}
            className="ui-button px-3 py-1.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Copy size={14} className="text-primary" />
            <span>내 문서로 복사</span>
          </button>
        )}

        {canEdit && (
          <button
            type="button"
            onClick={onSave}
            className="ui-button px-3 py-1.5 rounded-md border border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Save size={14} />
            <span>저장</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleDocs}
          className={`ui-button px-3 py-1.5 rounded-md border flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap ${
            showDocs
              ? "border-primary bg-primary/10 text-primary"
              : "border-outline-variant bg-surface-container-low text-on-surface hover:bg-surface-container"
          }`}
        >
          <BookOpen size={14} />
          <span>문법 Docs</span>
        </button>

        <button
          type="button"
          onClick={onReset}
          className="ui-button px-3 py-1.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
        >
          <RotateCcw size={14} />
          <span>비우기</span>
        </button>

        <button
          type="button"
          onClick={onCopy}
          className="ui-button px-3 py-1.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Copy size={14} />
          <span>복사</span>
        </button>

        <button
          type="button"
          onClick={onDownload}
          className="ui-button px-3.5 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Download size={14} />
          <span>.md</span>
        </button>
      </div>
    </div>
  );
}
