"use client";

import React, { useMemo, useState } from "react";
import {
  Plus,
  Search,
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
  ChevronRight,
  X,
} from "lucide-react";
import {
  ContextMenu,
  type ContextMenuHeader,
  type ContextMenuSection,
} from "@/components/common/ContextMenu";
import { useContextMenu } from "@/lib/hooks/useContextMenu";
import { PageHeader } from "@/components/common/PageHeader";
import { Pagination } from "@/components/common/Pagination";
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

type ScopeFilter = "all" | "global" | "personal" | "shared";

const SCOPE_TABS: ReadonlyArray<{ id: ScopeFilter; label: string }> = [
  { id: "all", label: "전체" },
  { id: "global", label: "공용 단어장" },
  { id: "personal", label: "내 단어장" },
  { id: "shared", label: "공유받은 단어장" },
];

const PAGE_SIZE = 10;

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
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>("all");
  const [currentPage, setCurrentPage] = useState(1);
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

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedSets = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage]
  );

  const canManage = (s: VocabSetItem) =>
    (s.scope === "personal" && !s.isSharedWithMe && s.ownerEmail === userEmail) ||
    (s.scope === "global" && isAdmin);

  const handleScope = (scope: ScopeFilter) => {
    setScopeFilter(scope);
    setCurrentPage(1);
  };

  const handleSearch = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  return (
    <div className="w-full space-y-4 pb-12">
      <PageHeader
        title="암기장"
        badge={`${filtered.length}개`}
        actions={
          <>
            <div className="relative w-44 sm:w-56 shrink-0">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="단어장 검색"
                aria-label="단어장 검색"
                className="w-full bg-surface-container-lowest border border-outline-variant rounded-md pl-8 pr-7 py-1.5 text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => handleSearch("")}
                  aria-label="검색어 지우기"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface cursor-pointer"
                >
                  <X size={12} />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={onCreatePersonal}
              className="ui-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Plus size={14} />
              <span>새 단어장</span>
            </button>
          </>
        }
      />

      {/* 밑줄 탭 */}
      <div className="flex items-center gap-4 border-b border-outline-variant overflow-x-auto no-scrollbar scrollbar-none flex-nowrap">
        {SCOPE_TABS.map((tab) => {
          const active = scopeFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleScope(tab.id)}
              className={`pb-2.5 text-xs font-medium border-b-2 transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                active
                  ? "border-primary text-primary"
                  : "border-transparent text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <div className="p-12 text-center bg-surface-container-lowest border border-outline-variant rounded-lg ui-caption text-on-surface-variant">
          단어장을 불러오는 중...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-outline-variant bg-surface-container-lowest px-6 py-16 text-center space-y-2">
          <p className="text-sm font-medium text-on-surface">
            {searchQuery.trim() ? "검색 결과가 없습니다." : "등록된 단어장이 없습니다."}
          </p>
          {searchQuery.trim() ? (
            <button
              type="button"
              onClick={() => handleSearch("")}
              className="ui-button px-3 py-1.5 rounded-md border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low cursor-pointer"
            >
              검색 초기화
            </button>
          ) : (
            <button
              type="button"
              onClick={onCreatePersonal}
              className="ui-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer"
            >
              <Plus size={14} />
              <span>첫 단어장 만들기</span>
            </button>
          )}
        </div>
      ) : (
        <div
          onContextMenu={(e) => openContextMenu(e, null)}
          className="rounded-lg border border-outline-variant bg-surface-container-lowest divide-y divide-outline-variant overflow-hidden"
        >
          {pagedSets.map((s) => (
            <div
              key={s._id}
              onClick={() => onSelectSet(s._id)}
              onContextMenu={(e) => {
                e.stopPropagation();
                openContextMenu(e, s);
              }}
              className="group flex items-center gap-3.5 px-4 py-3 hover:bg-surface-container-low transition-colors cursor-pointer"
            >
              <div className="w-14 h-11 rounded-md border border-outline-variant bg-surface-container-low flex flex-col items-center justify-center shrink-0 leading-tight">
                <span className="text-sm font-semibold text-on-surface tabular-nums">
                  {s.entries?.length || 0}
                </span>
                <span className="text-[11px] text-on-surface-variant">단어</span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 min-w-0 flex-wrap">
                  <h3 className="text-sm font-medium text-on-surface group-hover:text-primary truncate transition-colors">
                    {s.title}
                  </h3>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-surface-container text-[11px] text-on-surface-variant shrink-0">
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
                  {s.category && (
                    <span className="hidden sm:inline text-[11px] text-on-surface-variant">
                      {s.category}
                    </span>
                  )}
                </div>
                <p className="text-xs text-on-surface-variant truncate mt-0.5">
                  {s.description ||
                    (s.entries?.slice(0, 3).map((e) => `${e.term}=${e.meaning}`).join(", ") ||
                      "단어 없음")}
                </p>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {canManage(s) && (
                  <div
                    className="flex items-center gap-0.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {s.scope === "personal" && onShareSet && (
                      <button
                        type="button"
                        onClick={() => onShareSet(s)}
                        className="p-1.5 rounded-md text-on-surface-variant hover:text-primary hover:bg-surface-container cursor-pointer transition-colors"
                        title="단어장 공유"
                        aria-label="단어장 공유"
                      >
                        <Share2 size={14} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onEditSet(s)}
                      className="p-1.5 rounded-md text-on-surface-variant hover:text-primary hover:bg-surface-container cursor-pointer transition-colors"
                      title="단어장 수정"
                      aria-label="단어장 수정"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSet(s)}
                      className="p-1.5 rounded-md text-on-surface-variant hover:text-error hover:bg-error/10 cursor-pointer transition-colors"
                      title="단어장 삭제"
                      aria-label="단어장 삭제"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
                <ChevronRight
                  size={14}
                  className="text-on-surface-variant/60 group-hover:text-primary transition-colors ml-1 hidden sm:block"
                />
              </div>
            </div>
          ))}
        </div>
      )}

      <Pagination
        currentPage={safePage}
        totalItems={filtered.length}
        pageSize={PAGE_SIZE}
        onPageChange={setCurrentPage}
      />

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
