"use client";

import React, { useMemo, useState } from "react";
import {
  Plus,
  Search,
  BookA,
  Pencil,
  Trash2,
  Globe,
  User,
  Users,
  Share2,
  FileSpreadsheet,
  List,
  Layers,
  CheckSquare,
} from "lucide-react";
import {
  ContextMenu,
  type ContextMenuHeader,
  type ContextMenuSection,
} from "@/components/common/ContextMenu";
import { useContextMenu } from "@/lib/hooks/useContextMenu";
import { PageHeader } from "@/components/common/PageHeader";
import type { VocabExamMode, VocabSetItem, VocabStudyTab } from "./types";

interface VocabGalleryProps {
  sets: VocabSetItem[];
  isLoading: boolean;
  userEmail?: string | null;
  isAdmin: boolean;
  onSelectSet: (id: string, tab?: VocabStudyTab, examMode?: VocabExamMode) => void;
  onCreatePersonal: () => void;
  onEditSet: (set: VocabSetItem) => void;
  onDeleteSet: (set: VocabSetItem) => void;
  onShareSet?: (set: VocabSetItem) => void;
}

export function VocabGallery({
  sets,
  isLoading,
  userEmail,
  isAdmin,
  onSelectSet,
  onCreatePersonal,
  onEditSet,
  onDeleteSet,
  onShareSet,
}: VocabGalleryProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [scopeFilter, setScopeFilter] = useState<"all" | "global" | "personal" | "shared">("all");
  const { menuState, openContextMenu, closeContextMenu } =
    useContextMenu<VocabSetItem | null>();

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sets.filter((s) => {
      const matchScope =
        scopeFilter === "all" ||
        (scopeFilter === "shared"
          ? Boolean(s.isSharedWithMe)
          : scopeFilter === "personal"
          ? s.scope === "personal" && !s.isSharedWithMe
          : s.scope === scopeFilter);
      const matchQuery =
        !q ||
        s.title.toLowerCase().includes(q) ||
        (s.description || "").toLowerCase().includes(q) ||
        (s.category || "").toLowerCase().includes(q);
      return matchScope && matchQuery;
    });
  }, [sets, searchQuery, scopeFilter]);

  const canManage = (s: VocabSetItem) =>
    (s.scope === "personal" && !s.isSharedWithMe && s.ownerEmail === userEmail) ||
    (s.scope === "global" && isAdmin);

  return (
    <div className="w-full space-y-5 pb-12">
      <PageHeader
        title="암기장"
        subtitle="a=b 형식 단어장을 빈칸 채우기 워크시트(키보드·손글씨·PDF 재업로드 채점), 단어 카드, 4지선다 시험으로 학습하세요."
        actions={
          <button
            type="button"
            onClick={onCreatePersonal}
            className="ui-button inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Plus size={14} />
            <span>내 단어장 만들기</span>
          </button>
        }
      />

      {/* 필터 & 검색 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-surface-container-lowest border border-outline-variant rounded-xl p-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scrollbar-none flex-nowrap">
          {[
            { id: "all", label: "전체" },
            { id: "global", label: "공용 단어장" },
            { id: "personal", label: "내 단어장" },
            { id: "shared", label: "공유받은 단어장" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setScopeFilter(tab.id as "all" | "global" | "personal" | "shared")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer shrink-0 whitespace-nowrap transition-colors ${
                scopeFilter === tab.id
                  ? "bg-primary text-on-primary"
                  : "bg-surface-container text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            size={13}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="단어장 검색..."
            className="w-full pl-8 pr-3 py-1.5 bg-surface-container-low border border-outline-variant rounded-lg text-xs text-on-surface outline-hidden focus:border-primary"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="p-12 text-center bg-surface-container-lowest border border-outline-variant rounded-xl ui-caption text-on-surface-variant">
          단어장을 불러오는 중...
        </div>
      ) : (
        <div
          onContextMenu={(e) => openContextMenu(e, null)}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
        >
          <button
            type="button"
            onClick={onCreatePersonal}
            className="min-h-[168px] p-5 rounded-xl border border-dashed border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low hover:border-primary/60 flex flex-col items-center justify-center gap-2 transition-colors cursor-pointer group"
          >
            <div className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center group-hover:bg-primary/10">
              <Plus size={18} className="text-primary" />
            </div>
            <span className="ui-card-title text-on-surface group-hover:text-primary">
              새 개인 단어장 추가
            </span>
            <span className="ui-caption text-on-surface-variant">
              a=b 붙여넣기 대량 등록 지원
            </span>
          </button>

          {filtered.map((s) => (
            <div
              key={s._id}
              onClick={() => onSelectSet(s._id)}
              onContextMenu={(e) => {
                e.stopPropagation();
                openContextMenu(e, s);
              }}
              className="min-h-[168px] p-4 rounded-xl border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low hover:border-primary/50 flex flex-col justify-between gap-3 transition-colors cursor-pointer group"
            >
              <div className="space-y-2 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="ui-badge inline-flex items-center gap-1 px-2 py-0.5 rounded bg-surface-container text-primary font-semibold">
                    {s.scope === "global" ? (
                      <Globe size={10} />
                    ) : s.isSharedWithMe ? (
                      <Users size={10} />
                    ) : (
                      <User size={10} />
                    )}
                    <span>
                      {s.scope === "global" ? "공용" : s.isSharedWithMe ? "공유받음" : "개인"}
                    </span>
                  </span>
                  <div className="flex items-center gap-1">
                    <span className="ui-caption text-on-surface-variant">{s.category}</span>
                    {canManage(s) && (
                      <div
                        className="flex items-center gap-0.5 ml-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {s.scope === "personal" && onShareSet && (
                          <button
                            type="button"
                            onClick={() => onShareSet(s)}
                            className="p-1 rounded text-on-surface-variant hover:text-primary hover:bg-surface-container cursor-pointer"
                            title="단어장 공유"
                          >
                            <Share2 size={12} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onEditSet(s)}
                          className="p-1 rounded text-on-surface-variant hover:text-primary hover:bg-surface-container cursor-pointer"
                          title="단어장 수정"
                        >
                          <Pencil size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSet(s)}
                          className="p-1 rounded text-on-surface-variant hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                          title="단어장 삭제"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <h3 className="ui-card-title text-on-surface group-hover:text-primary truncate">
                  {s.title}
                </h3>
                <p className="ui-caption text-on-surface-variant line-clamp-2">
                  {s.description ||
                    (s.entries?.slice(0, 2).map((e) => `${e.term}=${e.meaning}`).join(", ") ||
                      "단어를 추가해 학습을 시작하세요.")}
                </p>
              </div>

              <div className="pt-2.5 border-t border-outline-variant flex items-center justify-between text-xs text-on-surface-variant">
                <span className="inline-flex items-center gap-1 font-medium text-on-surface">
                  <BookA size={13} className="text-primary" />
                  <span className="tabular-nums">{s.entries?.length || 0}단어</span>
                </span>
                <span className="text-[11px] font-medium text-primary">학습 시작</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <ContextMenu
        isOpen={Boolean(menuState)}
        x={menuState?.x ?? 0}
        y={menuState?.y ?? 0}
        onClose={closeContextMenu}
        header={
          menuState?.data
            ? ({
                title: menuState.data.title,
                badge: `${menuState.data.scope === "global" ? "공용" : "개인"} · ${menuState.data.entries?.length || 0}단어`,
                subtitle: menuState.data.category,
              } satisfies ContextMenuHeader)
            : ({
                title: "암기장",
                badge: `${filtered.length}개 세트`,
              } satisfies ContextMenuHeader)
        }
        sections={
          (menuState?.data
            ? [
                {
                  id: "vocab-open-modes",
                  title: "학습 모드 바로 열기",
                  items: [
                    {
                      id: "open-list",
                      label: "단어장 리스트 보기",
                      icon: <List size={14} className="text-primary" />,
                      variant: "primary",
                      onClick: () => onSelectSet(menuState.data!._id, "list"),
                    },
                    {
                      id: "open-flashcard",
                      label: "단어 카드로 암기",
                      icon: <Layers size={14} />,
                      onClick: () => onSelectSet(menuState.data!._id, "flashcard"),
                    },
                    {
                      id: "open-worksheet",
                      label: "시험 · 빈칸 워크시트",
                      icon: <FileSpreadsheet size={14} />,
                      onClick: () => onSelectSet(menuState.data!._id, "exam", "worksheet"),
                    },
                    {
                      id: "open-quiz",
                      label: "시험 · 4지선다 시험",
                      icon: <CheckSquare size={14} />,
                      onClick: () => onSelectSet(menuState.data!._id, "exam", "quiz"),
                    },
                  ],
                },
                ...(canManage(menuState.data)
                  ? [
                      {
                        id: "vocab-manage",
                        items: [
                          {
                            id: "edit-vocab-set",
                            label: "단어장 수정",
                            icon: <Pencil size={14} className="text-primary" />,
                            onClick: () => onEditSet(menuState.data!),
                          },
                          {
                            id: "delete-vocab-set",
                            label: "단어장 삭제",
                            icon: <Trash2 size={14} />,
                            variant: "danger" as const,
                            onClick: () => onDeleteSet(menuState.data!),
                          },
                        ],
                      },
                    ]
                  : []),
              ]
            : [
                {
                  id: "vocab-gallery-empty",
                  items: [
                    {
                      id: "create-personal-vocab",
                      label: "새 개인 단어장 만들기",
                      icon: <Plus size={14} className="text-primary" />,
                      variant: "primary",
                      onClick: onCreatePersonal,
                    },
                  ],
                },
              ]) satisfies ContextMenuSection[]
        }
      />
    </div>
  );
}
