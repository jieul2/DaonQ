"use client";

import React from "react";
import { BookOpen, Loader2, Lock } from "lucide-react";
import { signIn } from "next-auth/react";
import { DiaryCard } from "./DiaryCard";
import type { DiaryContextMenuTarget, DiaryType } from "./types";

interface DiarySectionProps {
  isAuthenticated: boolean;
  isLoading: boolean;
  diaries: DiaryType[];
  expandedDiaryIds: Set<string>;
  onToggleExpand: (id: string) => void;
  onExportToNote: (diary: DiaryType) => void;
  onEditDiary: (diary: DiaryType) => void;
  onOpenWriteModal: () => void;
  onViewImage: (url: string) => void;
  onContextMenu: (e: React.MouseEvent, target: DiaryContextMenuTarget) => void;
}

export function DiarySection({
  isAuthenticated,
  isLoading,
  diaries,
  expandedDiaryIds,
  onToggleExpand,
  onExportToNote,
  onEditDiary,
  onOpenWriteModal,
  onViewImage,
  onContextMenu,
}: DiarySectionProps) {
  return (
    <div className="flex flex-col gap-space-md">
      {!isAuthenticated ? (
        <div className="p-12 text-center bg-surface-container-lowest rounded-2xl border border-outline-variant flex flex-col items-center gap-3">
          <Lock className="w-12 h-12 text-on-surface-variant opacity-40" />
          <p className="font-headline-sm font-bold text-on-surface">로그인이 필요한 기능입니다</p>
          <p className="text-body-sm text-on-surface-variant">
            하루 1회 나만의 소중한 하루와 일상을 기록해보세요.
          </p>
          <button
            type="button"
            onClick={() => signIn()}
            className="px-5 py-2 rounded-xl bg-primary text-on-primary font-bold text-body-sm shadow-xs cursor-pointer"
          >
            로그인하러 가기
          </button>
        </div>
      ) : isLoading ? (
        <div className="p-12 text-center text-on-surface-variant flex items-center justify-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-primary" />
          <span>일기 데이터를 불러오는 중...</span>
        </div>
      ) : diaries.length === 0 ? (
        <div className="p-12 text-center bg-surface-container-lowest rounded-2xl border border-outline-variant flex flex-col items-center gap-3">
          <BookOpen className="w-12 h-12 text-on-surface-variant opacity-40" />
          <p className="ui-card-title">작성된 일기가 없습니다</p>
          <p className="ui-caption">
            오늘 하루를 보내며 느낀 생각이나 소중한 순간, 사진을 첫 일기로 남겨보세요.
          </p>
          <button
            type="button"
            onClick={onOpenWriteModal}
            className="px-5 py-2 rounded-xl bg-primary text-on-primary font-bold text-body-sm shadow-xs cursor-pointer"
          >
            + 첫 일기 작성하기
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 items-start">
          {diaries.map((diary) => (
            <DiaryCard
              key={diary._id}
              diary={diary}
              isExpanded={expandedDiaryIds.has(diary._id)}
              onToggleExpand={onToggleExpand}
              onExportToNote={onExportToNote}
              onEdit={onEditDiary}
              onViewImage={onViewImage}
              onContextMenu={onContextMenu}
            />
          ))}
        </div>
      )}
    </div>
  );
}
