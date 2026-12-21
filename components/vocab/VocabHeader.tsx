"use client";

import React from "react";
import { ArrowLeft, Pencil, List, Layers, ClipboardCheck } from "lucide-react";
import type { VocabSetItem, VocabStudyTab } from "./types";

interface VocabHeaderProps {
  vocabSet: VocabSetItem;
  activeTab: VocabStudyTab;
  canEdit: boolean;
  onBack: () => void;
  onTabChange: (tab: VocabStudyTab) => void;
  onEditSet: () => void;
}

const STUDY_TABS: { id: VocabStudyTab; label: string; icon: React.ComponentType<{ size?: number }> }[] = [
  { id: "list", label: "단어장 리스트", icon: List },
  { id: "flashcard", label: "단어 카드", icon: Layers },
  { id: "exam", label: "시험", icon: ClipboardCheck },
];

export function VocabHeader({
  vocabSet,
  activeTab,
  canEdit,
  onBack,
  onTabChange,
  onEditSet,
}: VocabHeaderProps) {
  return (
    <div className="space-y-3 pb-3 border-b border-outline-variant">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-container hover:bg-surface-container-high border border-outline-variant text-xs font-semibold text-on-surface cursor-pointer shrink-0"
          >
            <ArrowLeft size={14} className="text-primary" />
            <span>목록</span>
          </button>

          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="ui-page-title text-on-surface truncate">{vocabSet.title}</h1>
              <span className="ui-badge px-2 py-0.5 rounded bg-surface-container text-primary font-semibold">
                {vocabSet.scope === "global" ? "공용" : "개인"} · {vocabSet.entries.length}개
              </span>
            </div>
            {vocabSet.description && (
              <p className="ui-page-subtitle text-xs text-on-surface-variant line-clamp-1">
                {vocabSet.description}
              </p>
            )}
          </div>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={onEditSet}
            className="ui-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface cursor-pointer shrink-0 self-start md:self-auto"
          >
            <Pencil size={13} className="text-primary" />
            <span>단어 편집</span>
          </button>
        )}
      </div>

      {/* 학습 모드 탭 바 (단일 행 가로 스와이프) */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scrollbar-none flex-nowrap py-0.5">
        {STUDY_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer shrink-0 whitespace-nowrap transition-colors ${
                isActive
                  ? "bg-primary text-on-primary"
                  : "bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low"
              }`}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
