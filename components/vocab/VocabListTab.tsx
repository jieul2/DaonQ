"use client";

import React, { useMemo, useState } from "react";
import { Search, Eye, EyeOff, Shuffle, Copy, Check } from "lucide-react";
import { shuffleArray } from "@/lib/vocab/grader";
import { toast } from "@/lib/toast";
import {
  ContextMenu,
  type ContextMenuHeader,
  type ContextMenuSection,
} from "@/components/common/ContextMenu";
import { useContextMenu } from "@/lib/hooks/useContextMenu";
import {
  getVocabEntryKey,
  type VocabEntry,
  type VocabProgressMap,
} from "./types";

interface VocabListTabProps {
  entries: VocabEntry[];
  progressMap: VocabProgressMap;
  onToggleMastered: (entryKey: string, nextMastered: boolean) => void;
}

export function VocabListTab({
  entries,
  progressMap,
  onToggleMastered,
}: VocabListTabProps) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "mastered" | "unmastered" | "wrong">("all");
  const [hideTerm, setHideTerm] = useState(false);
  const [hideMeaning, setHideMeaning] = useState(false);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [ordered, setOrdered] = useState<VocabEntry[]>(entries);
  const { menuState, openContextMenu, closeContextMenu } = useContextMenu<VocabEntry>();

  const visibleEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ordered.filter((e) => {
      const matchQuery =
        !q ||
        e.term.toLowerCase().includes(q) ||
        e.meaning.toLowerCase().includes(q) ||
        (e.example || "").toLowerCase().includes(q);
      if (!matchQuery) return false;
      const p = progressMap[getVocabEntryKey(e)];
      if (statusFilter === "mastered") return Boolean(p?.mastered);
      if (statusFilter === "unmastered") return !p?.mastered;
      if (statusFilter === "wrong") return Boolean(p?.recentResults?.includes(false));
      return true;
    });
  }, [ordered, query, statusFilter, progressMap]);

  const masteredCount = useMemo(
    () => entries.filter((e) => Boolean(progressMap[getVocabEntryKey(e)]?.mastered)).length,
    [entries, progressMap]
  );

  const toggleReveal = (key: string) => {
    setRevealed((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 bg-surface-container-lowest border border-outline-variant rounded-xl p-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search
              size={13}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="단어 또는 뜻 검색..."
              className="w-full pl-8 pr-3 py-1.5 bg-surface-container-low border border-outline-variant rounded-lg text-xs text-on-surface outline-hidden focus:border-primary"
            />
          </div>

          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar scrollbar-none flex-nowrap">
            {[
              { id: "all", label: `전체 ${entries.length}` },
              { id: "mastered", label: `암기완료 ${masteredCount}` },
              { id: "unmastered", label: "미암기" },
              { id: "wrong", label: "최근 오답" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id as "all" | "mastered" | "unmastered" | "wrong")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer shrink-0 whitespace-nowrap ${
                  statusFilter === f.id
                    ? "bg-primary text-on-primary"
                    : "bg-surface-container text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scrollbar-none flex-nowrap">
          <button
            type="button"
            onClick={() => {
              setHideTerm((v) => !v);
              setRevealed({});
            }}
            className={`ui-button inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border text-xs cursor-pointer shrink-0 whitespace-nowrap ${
              hideTerm
                ? "border-primary bg-primary/10 text-primary"
                : "border-outline-variant bg-surface-container-low text-on-surface"
            }`}
          >
            {hideTerm ? <EyeOff size={13} /> : <Eye size={13} />}
            <span>영어 가리기</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setHideMeaning((v) => !v);
              setRevealed({});
            }}
            className={`ui-button inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border text-xs cursor-pointer shrink-0 whitespace-nowrap ${
              hideMeaning
                ? "border-primary bg-primary/10 text-primary"
                : "border-outline-variant bg-surface-container-low text-on-surface"
            }`}
          >
            {hideMeaning ? <EyeOff size={13} /> : <Eye size={13} />}
            <span>뜻 가리기</span>
          </button>
          <button
            type="button"
            onClick={() => setOrdered(shuffleArray(entries))}
            className="ui-button inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface text-xs cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Shuffle size={13} />
            <span>섞기</span>
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-outline-variant bg-surface-container-lowest overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="bg-surface-container-low border-b border-outline-variant text-on-surface-variant text-xs">
              <th className="py-2.5 px-3 w-12 text-center font-semibold">No.</th>
              <th className="py-2.5 px-3 w-[28%] font-semibold">영어 단어 / 숙어</th>
              <th className="py-2.5 px-3 w-[28%] font-semibold">뜻</th>
              <th className="py-2.5 px-3 hidden lg:table-cell font-semibold">예문</th>
              <th className="py-2.5 px-3 w-[180px] text-right font-semibold whitespace-nowrap">
                암기 · 최근 5회
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {visibleEntries.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 text-center ui-caption text-on-surface-variant">
                  표시할 단어가 없습니다.
                </td>
              </tr>
            ) : (
              visibleEntries.map((entry, idx) => {
                const entryKey = getVocabEntryKey(entry);
                const key = entryKey || `${idx}-${entry.term}`;
                const progress = progressMap[entryKey];
                const isMastered = Boolean(progress?.mastered);
                const recent = progress?.recentResults || [];
                const termHidden = hideTerm && !revealed[`t:${key}`];
                const meaningHidden = hideMeaning && !revealed[`m:${key}`];
                const slots: Array<boolean | null> = Array.from({ length: 5 }, (_, slotIdx) => {
                  const offset = 5 - recent.length;
                  return slotIdx < offset ? null : recent[slotIdx - offset];
                });
                const summaryLabel =
                  recent.length > 0
                    ? `최근 ${recent.length}회: ${recent.map((r) => (r ? "O" : "X")).join(" ")}`
                    : "시험 기록 없음";

                return (
                  <tr
                    key={key}
                    onContextMenu={(e) => openContextMenu(e, entry)}
                    className="hover:bg-surface-container-low/60 transition-colors"
                  >
                    <td className="py-2.5 px-3 text-center font-mono text-xs text-on-surface-variant">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-on-surface">
                      <button
                        type="button"
                        onClick={() => hideTerm && toggleReveal(`t:${key}`)}
                        className={`text-left w-full ${
                          hideTerm ? "cursor-pointer" : "cursor-default"
                        }`}
                      >
                        {termHidden ? (
                          <span className="inline-block px-3 py-0.5 rounded bg-surface-container text-on-surface-variant text-xs">
                            클릭해서 확인
                          </span>
                        ) : (
                          entry.term
                        )}
                      </button>
                    </td>
                    <td className="py-2.5 px-3 text-on-surface">
                      <button
                        type="button"
                        onClick={() => hideMeaning && toggleReveal(`m:${key}`)}
                        className={`text-left w-full ${
                          hideMeaning ? "cursor-pointer" : "cursor-default"
                        }`}
                      >
                        {meaningHidden ? (
                          <span className="inline-block px-3 py-0.5 rounded bg-surface-container text-on-surface-variant text-xs">
                            클릭해서 확인
                          </span>
                        ) : (
                          entry.meaning
                        )}
                      </button>
                    </td>
                    <td className="py-2.5 px-3 hidden lg:table-cell text-xs text-on-surface-variant">
                      {entry.example || "-"}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="inline-flex flex-col items-end gap-1">
                        <button
                          type="button"
                          onClick={() => onToggleMastered(entryKey, !isMastered)}
                          className={`ui-badge inline-flex items-center gap-1 px-2 py-0.5 rounded-full border cursor-pointer transition-colors ${
                            isMastered
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 font-semibold"
                              : "bg-surface-container text-on-surface-variant border-outline-variant hover:text-on-surface"
                          }`}
                          title={isMastered ? "클릭하여 미암기로 변경" : "클릭하여 암기완료 표시"}
                        >
                          {isMastered && <Check size={10} />}
                          <span>{isMastered ? "암기완료" : "미암기"}</span>
                        </button>
                        <div
                          className="inline-flex items-center gap-1"
                          title={summaryLabel}
                          aria-label={summaryLabel}
                        >
                          {slots.map((res, sIdx) => (
                            <span
                              key={sIdx}
                              className={`w-4 h-4 rounded-sm text-[9px] font-mono font-bold inline-flex items-center justify-center border ${
                                res === true
                                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
                                  : res === false
                                  ? "bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30"
                                  : "bg-surface-container-low text-on-surface-variant/40 border-outline-variant"
                              }`}
                            >
                              {res === true ? "O" : res === false ? "X" : "-"}
                            </span>
                          ))}
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <ContextMenu
        isOpen={Boolean(menuState)}
        x={menuState?.x ?? 0}
        y={menuState?.y ?? 0}
        onClose={closeContextMenu}
        header={
          menuState?.data
            ? ({
                title: menuState.data.term,
                subtitle: menuState.data.meaning,
              } satisfies ContextMenuHeader)
            : undefined
        }
        sections={
          (menuState?.data
            ? [
                {
                  id: "vocab-list-copy",
                  items: [
                    {
                      id: "copy-term",
                      label: "영어 표현 복사",
                      icon: <Copy size={14} />,
                      onClick: async () => {
                        try {
                          await navigator.clipboard.writeText(menuState.data.term);
                          toast.success("영어 표현을 복사했습니다.");
                        } catch {
                          toast.error("복사에 실패했습니다.");
                        }
                      },
                    },
                    {
                      id: "copy-meaning",
                      label: "뜻 복사",
                      icon: <Copy size={14} />,
                      onClick: async () => {
                        try {
                          await navigator.clipboard.writeText(menuState.data.meaning);
                          toast.success("뜻을 복사했습니다.");
                        } catch {
                          toast.error("복사에 실패했습니다.");
                        }
                      },
                    },
                    ...(menuState.data.example
                      ? [
                          {
                            id: "copy-example",
                            label: "예문 복사",
                            icon: <Copy size={14} />,
                            onClick: async () => {
                              try {
                                await navigator.clipboard.writeText(menuState.data.example || "");
                                toast.success("예문을 복사했습니다.");
                              } catch {
                                toast.error("복사에 실패했습니다.");
                              }
                            },
                          },
                        ]
                      : []),
                  ],
                },
                {
                  id: "vocab-list-view",
                  items: [
                    {
                      id: "toggle-hide-meaning",
                      label: hideMeaning ? "뜻 보이기" : "뜻 가리기",
                      icon: hideMeaning ? <Eye size={14} /> : <EyeOff size={14} />,
                      onClick: () => {
                        setHideMeaning((v) => !v);
                        setRevealed({});
                      },
                    },
                    {
                      id: "toggle-hide-term",
                      label: hideTerm ? "영어 보이기" : "영어 가리기",
                      icon: hideTerm ? <Eye size={14} /> : <EyeOff size={14} />,
                      onClick: () => {
                        setHideTerm((v) => !v);
                        setRevealed({});
                      },
                    },
                    {
                      id: "shuffle-list",
                      label: "목록 섞기",
                      icon: <Shuffle size={14} className="text-primary" />,
                      onClick: () => setOrdered(shuffleArray(entries)),
                    },
                  ],
                },
              ]
            : []) satisfies ContextMenuSection[]
        }
      />
    </div>
  );
}
