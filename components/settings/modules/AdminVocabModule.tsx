"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Plus, Search, Pencil, Trash2, Eye, EyeOff, ExternalLink, X } from "lucide-react";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import { Pagination } from "@/components/common/Pagination";
import type { VocabSetItem } from "@/components/vocab/types";
import { VocabSetFormModal } from "@/components/vocab/modals/VocabSetFormModal";
import { AdminVocabOcrPanel } from "./AdminVocabOcrPanel";

const PAGE_SIZE = 15;

export function AdminVocabModule() {
  const { data: session, status } = useSession();
  const isAdmin = session?.user?.role === "admin";

  const [sets, setSets] = useState<VocabSetItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSet, setEditingSet] = useState<VocabSetItem | null>(null);
  const [adminTab, setAdminTab] = useState<"sets" | "ocr">("sets");
  const [pendingOcrCount, setPendingOcrCount] = useState(0);

  useEffect(() => {
    if (status === "loading" || !isAdmin) return;
    let ignore = false;
    async function loadCount() {
      try {
        const res = await fetch("/api/vocab/ocr-requests?mode=admin&countOnly=true", {
          cache: "no-store",
        });
        if (res.ok && !ignore) {
          const data = await res.json();
          if (typeof data.pendingCount === "number") setPendingOcrCount(data.pendingCount);
        }
      } catch {}
    }
    loadCount();
    const onUpdate = () => loadCount();
    window.addEventListener("daonq:vocab-ocr-updated", onUpdate);
    return () => {
      ignore = true;
      window.removeEventListener("daonq:vocab-ocr-updated", onUpdate);
    };
  }, [isAdmin, status]);

  useEffect(() => {
    if (status === "loading" || !isAdmin) return;
    let ignore = false;
    async function load() {
      try {
        const res = await fetch("/api/vocab/sets?mode=admin");
        if (res.ok && !ignore) {
          const data = await res.json();
          setSets(Array.isArray(data.sets) ? data.sets : []);
        }
      } catch (err) {
        console.error("Failed to fetch admin vocab sets:", err);
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, [isAdmin, status]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sets;
    return sets.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        (s.description || "").toLowerCase().includes(q) ||
        (s.category || "").toLowerCase().includes(q)
    );
  }, [sets, query]);

  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)));
  const pagedSets = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage]
  );

  if (status === "loading") {
    return (
      <div className="p-10 text-center text-xs text-on-surface-variant">권한 확인 중...</div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="p-10 text-center border border-dashed border-outline-variant rounded-lg space-y-1">
        <p className="text-sm font-medium text-on-surface">관리자 권한이 필요합니다.</p>
        <p className="text-xs text-on-surface-variant">
          공용 단어장은 관리자만 관리할 수 있습니다.
        </p>
      </div>
    );
  }

  const handleTogglePublished = async (target: VocabSetItem) => {
    const nextVal = !target.isPublished;
    const res = await fetch("/api/vocab/sets", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ _id: target._id, isPublished: nextVal }),
    });
    if (res.ok) {
      setSets((prev) =>
        prev.map((s) => (s._id === target._id ? { ...s, isPublished: nextVal } : s))
      );
      toast.success(nextVal ? "공개했습니다." : "비공개로 전환했습니다.");
    } else {
      toast.error("공개 상태 변경 실패");
    }
  };

  const handleDelete = async (target: VocabSetItem) => {
    const ok = await alertModal.confirm({
      title: "공용 단어장 삭제",
      message: `'${target.title}' 단어장을 삭제하시겠습니까?`,
      confirmText: "삭제",
      cancelText: "취소",
      isDestructive: true,
    });
    if (!ok) return;

    const res = await fetch(`/api/vocab/sets?id=${encodeURIComponent(target._id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setSets((prev) => prev.filter((s) => s._id !== target._id));
      toast.success("삭제했습니다.");
    } else {
      toast.error("삭제 실패");
    }
  };

  const totalEntries = sets.reduce((sum, s) => sum + (s.entries?.length || 0), 0);

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-outline-variant">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="ui-section-title text-on-surface">단어 관리</h2>
          <span className="text-xs text-on-surface-variant tabular-nums">
            {sets.length}세트 · {totalEntries}단어
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/vocab"
            className="ui-button inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface"
          >
            <ExternalLink size={13} />
            <span>암기장</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              setEditingSet(null);
              setIsFormOpen(true);
            }}
            className="ui-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer"
          >
            <Plus size={14} />
            <span>공용 등록</span>
          </button>
        </div>
      </div>

      {/* 언더라인 탭 + 검색 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-outline-variant">
        <div className="flex items-center gap-4 shrink-0">
          <button
            type="button"
            onClick={() => setAdminTab("sets")}
            className={`pb-2 text-xs sm:text-sm border-b-2 -mb-px cursor-pointer transition-colors ${
              adminTab === "sets"
                ? "border-primary text-primary font-semibold"
                : "border-transparent text-on-surface-variant hover:text-on-surface"
            }`}
          >
            공용 단어장
          </button>
          <button
            type="button"
            onClick={() => setAdminTab("ocr")}
            className={`pb-2 text-xs sm:text-sm border-b-2 -mb-px cursor-pointer transition-colors inline-flex items-center gap-1.5 ${
              adminTab === "ocr"
                ? "border-primary text-primary font-semibold"
                : "border-transparent text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <span>AI 채점 승인</span>
            {pendingOcrCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-error text-on-error text-[11px] font-medium tabular-nums leading-none">
                {pendingOcrCount}
              </span>
            )}
          </button>
        </div>

        {adminTab === "sets" && (
          <div className="relative pb-2 sm:pb-1.5 w-full sm:w-56 shrink-0">
            <Search
              size={13}
              className="absolute left-2.5 top-[15px] sm:top-[13px] -translate-y-1/2 text-on-surface-variant pointer-events-none"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="단어장 검색"
              aria-label="단어장 검색"
              className="w-full pl-8 pr-7 py-1.5 bg-surface-container-lowest border border-outline-variant rounded-md text-xs text-on-surface focus:outline-none focus:border-primary"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setPage(1);
                }}
                aria-label="검색어 지우기"
                className="absolute right-2 top-[15px] sm:top-[13px] -translate-y-1/2 text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                <X size={12} />
              </button>
            )}
          </div>
        )}
      </div>

      {adminTab === "ocr" ? (
        <AdminVocabOcrPanel onPendingCountChange={setPendingOcrCount} />
      ) : (
        <>
          <div className="rounded-lg border border-outline-variant bg-surface-container-lowest overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-surface-container-low border-b border-outline-variant text-on-surface-variant">
                  <th className="py-2 px-4 font-medium">제목</th>
                  <th className="py-2 px-3 font-medium">분류</th>
                  <th className="py-2 px-3 font-medium">단어</th>
                  <th className="py-2 px-3 font-medium">상태</th>
                  <th className="py-2 px-4 font-medium text-right">관리</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {isLoading ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-on-surface-variant">
                      불러오는 중...
                    </td>
                  </tr>
                ) : pagedSets.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-on-surface-variant">
                      등록된 공용 단어장이 없습니다.
                    </td>
                  </tr>
                ) : (
                  pagedSets.map((s) => (
                    <tr key={s._id} className="hover:bg-surface-container-low/60 transition-colors">
                      <td className="py-2.5 px-4">
                        <div className="text-sm font-medium text-on-surface">{s.title}</div>
                        {s.description && (
                          <div className="text-xs text-on-surface-variant truncate max-w-md">
                            {s.description}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-on-surface-variant whitespace-nowrap">
                        {s.category}
                      </td>
                      <td className="py-2.5 px-3 text-on-surface tabular-nums whitespace-nowrap">
                        {s.entries?.length || 0}개
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleTogglePublished(s)}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer border ${
                            s.isPublished
                              ? "bg-primary/10 text-primary border-primary/25"
                              : "bg-surface-container text-on-surface-variant border-outline-variant"
                          }`}
                        >
                          {s.isPublished ? <Eye size={11} /> : <EyeOff size={11} />}
                          <span>{s.isPublished ? "공개" : "비공개"}</span>
                        </button>
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap space-x-0.5">
                        <Link
                          href={`/vocab?id=${s._id}`}
                          className="inline-flex p-1.5 rounded text-on-surface-variant hover:text-primary hover:bg-surface-container align-middle"
                          title="학습 화면"
                        >
                          <ExternalLink size={13} />
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSet(s);
                            setIsFormOpen(true);
                          }}
                          className="p-1.5 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container cursor-pointer align-middle"
                          title="수정"
                          aria-label="수정"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(s)}
                          className="p-1.5 rounded text-on-surface-variant hover:text-error hover:bg-error/10 cursor-pointer align-middle"
                          title="삭제"
                          aria-label="삭제"
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={safePage}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </>
      )}

      {isFormOpen && (
        <VocabSetFormModal
          key={editingSet?._id || "new-global"}
          isOpen={isFormOpen}
          editingSet={editingSet}
          scope="global"
          onClose={() => {
            setIsFormOpen(false);
            setEditingSet(null);
          }}
          onSaved={(saved, isEdit) => {
            if (isEdit) {
              setSets((prev) => prev.map((item) => (item._id === saved._id ? saved : item)));
            } else {
              setSets((prev) => [saved, ...prev]);
            }
          }}
        />
      )}
    </div>
  );
}
