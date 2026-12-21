"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  ExternalLink,
  ShieldAlert,
  BookA,
} from "lucide-react";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import type { VocabSetItem } from "@/components/vocab/types";
import { VocabSetFormModal } from "@/components/vocab/modals/VocabSetFormModal";
import { AdminVocabOcrPanel } from "./AdminVocabOcrPanel";

export function AdminVocabModule() {
  const { data: session, status } = useSession();
  const isAdmin = session?.user?.role === "admin";

  const [sets, setSets] = useState<VocabSetItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [query, setQuery] = useState("");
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

  if (status === "loading") {
    return (
      <div className="p-10 text-center bg-surface-container-lowest border border-outline-variant rounded-xl ui-caption text-on-surface-variant">
        권한 확인 중...
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="p-10 text-center bg-surface-container-lowest border border-outline-variant rounded-xl space-y-2">
        <ShieldAlert size={28} className="mx-auto text-destructive" />
        <p className="ui-card-title text-on-surface">관리자 권한이 필요합니다.</p>
        <p className="ui-caption text-on-surface-variant">
          공용 영단어·숙어 세트는 관리자만 등록·수정·삭제할 수 있습니다.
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
      toast.success(nextVal ? "사용자에게 공개되었습니다." : "비공개로 전환했습니다.");
    } else {
      toast.error("공개 상태 변경 실패");
    }
  };

  const handleDelete = async (target: VocabSetItem) => {
    const ok = await alertModal.confirm({
      title: "공용 단어장 삭제",
      message: `'${target.title}' 공용 단어장을 영구 삭제하시겠습니까?`,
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
    <div className="space-y-4">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <BookA size={16} className="text-primary" />
            <h2 className="ui-section-title text-on-surface">공용 영단어 · 숙어 관리</h2>
          </div>
          <p className="ui-caption text-on-surface-variant">
            총 {sets.length}개 공용 단어장 · 누적 {totalEntries}개 단어/숙어 (a=b 일괄 등록 지원)
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/vocab"
            className="ui-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface"
          >
            <ExternalLink size={13} />
            <span>학습 페이지 보기</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              setEditingSet(null);
              setIsFormOpen(true);
            }}
            className="ui-button inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer"
          >
            <Plus size={14} />
            <span>공용 단어장 등록</span>
          </button>
        </div>
      </div>

      {/* 탭 전환: 공용 단어장 vs AI 채점 승인 대기함 */}
      <div className="flex items-center gap-1.5 border-b border-outline-variant pb-2">
        <button
          type="button"
          onClick={() => setAdminTab("sets")}
          className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
            adminTab === "sets"
              ? "bg-primary text-on-primary"
              : "bg-surface-container text-on-surface-variant hover:text-on-surface"
          }`}
        >
          공용 단어장 관리
        </button>
        <button
          type="button"
          onClick={() => setAdminTab("ocr")}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
            adminTab === "ocr"
              ? "bg-primary text-on-primary"
              : "bg-surface-container text-on-surface-variant hover:text-on-surface"
          }`}
        >
          <span>AI 채점 승인</span>
          {pendingOcrCount > 0 && (
            <span className="px-1.5 py-0.2 rounded-full bg-error text-white text-[10px] font-bold font-mono">
              {pendingOcrCount}
            </span>
          )}
        </button>
      </div>

      {adminTab === "ocr" ? (
        <AdminVocabOcrPanel onPendingCountChange={setPendingOcrCount} />
      ) : (
        <>
          <div className="relative max-w-sm">
        <Search
          size={13}
          className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant"
        />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="공용 단어장 검색..."
          className="w-full pl-8 pr-3 py-1.5 bg-surface-container-lowest border border-outline-variant rounded-lg text-xs text-on-surface outline-hidden focus:border-primary"
        />
      </div>

      <div className="rounded-xl border border-outline-variant bg-surface-container-lowest overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-surface-container-low border-b border-outline-variant text-on-surface-variant">
              <th className="py-2.5 px-3 font-semibold">제목</th>
              <th className="py-2.5 px-3 font-semibold">카테고리</th>
              <th className="py-2.5 px-3 font-semibold">단어 수</th>
              <th className="py-2.5 px-3 font-semibold">공개 상태</th>
              <th className="py-2.5 px-3 font-semibold text-right">관리</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {isLoading ? (
              <tr>
                <td colSpan={5} className="py-10 text-center ui-caption text-on-surface-variant">
                  불러오는 중...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 text-center ui-caption text-on-surface-variant">
                  등록된 공용 단어장이 없습니다. 상단 버튼으로 a=b 단어장을 등록해 보세요.
                </td>
              </tr>
            ) : (
              filtered.map((s) => (
                <tr key={s._id} className="hover:bg-surface-container-low/60">
                  <td className="py-2.5 px-3">
                    <div className="font-semibold text-on-surface">{s.title}</div>
                    {s.description && (
                      <div className="text-[11px] text-on-surface-variant line-clamp-1">
                        {s.description}
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-on-surface-variant">{s.category}</td>
                  <td className="py-2.5 px-3 font-mono font-semibold text-on-surface">
                    {s.entries?.length || 0}개
                  </td>
                  <td className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => handleTogglePublished(s)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer border ${
                        s.isPublished
                          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
                          : "bg-surface-container text-on-surface-variant border-outline-variant"
                      }`}
                    >
                      {s.isPublished ? <Eye size={11} /> : <EyeOff size={11} />}
                      <span>{s.isPublished ? "공개" : "비공개"}</span>
                    </button>
                  </td>
                  <td className="py-2.5 px-3 text-right whitespace-nowrap space-x-1">
                    <Link
                      href={`/vocab?id=${s._id}`}
                      className="inline-flex p-1.5 rounded text-on-surface-variant hover:text-primary hover:bg-surface-container align-middle"
                      title="학습 화면 열기"
                    >
                      <ExternalLink size={13} />
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSet(s);
                        setIsFormOpen(true);
                      }}
                      className="p-1.5 rounded text-on-surface-variant hover:text-primary hover:bg-surface-container cursor-pointer align-middle"
                      title="수정"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(s)}
                      className="p-1.5 rounded text-on-surface-variant hover:text-destructive hover:bg-destructive/10 cursor-pointer align-middle"
                      title="삭제"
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
