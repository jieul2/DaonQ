"use client";

import { PlusCircle, ScanText, Settings } from "lucide-react";

interface AdminQuestionsHeaderProps {
  onOpenSettings: () => void;
  onOpenAIModal: () => void;
  onOpenAddModal: () => void;
}

export function AdminQuestionsHeader({
  onOpenSettings,
  onOpenAIModal,
  onOpenAddModal,
}: AdminQuestionsHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-1">
      <div>
        <h2 className="ui-card-title text-on-surface">기출문제 관리</h2>
        <p className="ui-caption mt-0.5">
          등록된 기출문제를 수정·관리하고, 과목/회차별 출제 상태를 설정합니다.
        </p>
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        <button
          type="button"
          onClick={onOpenSettings}
          className="ui-button flex items-center gap-1.5 px-2.5 py-1.5 bg-surface-container-lowest hover:bg-surface-container-low text-on-surface rounded-md text-xs border border-outline-variant transition-colors cursor-pointer"
        >
          <Settings size={13} className="text-primary" />
          <span>출제 설정</span>
        </button>
        <button
          type="button"
          onClick={onOpenAIModal}
          className="ui-button flex items-center gap-1.5 px-2.5 py-1.5 bg-surface-container-lowest hover:bg-surface-container-low text-primary rounded-md text-xs border border-primary/30 transition-colors cursor-pointer"
          title="문서 스캔 또는 PDF 텍스트 기반 AI 문항 자동 등록 (준비 중)"
        >
          <ScanText size={13} className="text-primary" />
          <span>AI로 문제 등록</span>
          <span className="ui-badge text-[10px] px-1.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
            준비 중
          </span>
        </button>
        <button
          type="button"
          onClick={onOpenAddModal}
          className="ui-button flex items-center gap-1.5 bg-primary text-on-primary px-3 py-1.5 rounded-md text-xs hover:opacity-90 transition-opacity cursor-pointer"
        >
          <PlusCircle size={14} />
          <span>새 문제 추가</span>
        </button>
      </div>
    </div>
  );
}
