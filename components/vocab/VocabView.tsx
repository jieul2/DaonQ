"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { FileSpreadsheet, CheckSquare } from "lucide-react";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import type {
  VocabExamMode,
  VocabProgressMap,
  VocabSetItem,
  VocabStudyTab,
} from "./types";
import { VocabGallery } from "./VocabGallery";
import { VocabHeader } from "./VocabHeader";
import { VocabListTab } from "./VocabListTab";
import { VocabFlashcardTab } from "./VocabFlashcardTab";
import { VocabQuizTab } from "./VocabQuizTab";
import { VocabWorksheetTab } from "./VocabWorksheetTab";
import { VocabSetFormModal } from "./modals/VocabSetFormModal";
import { ShareResourceModal } from "@/components/common/ShareResourceModal";

export function VocabView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryId = searchParams.get("id");
  const { data: session } = useSession();
  const userEmail = session?.user?.email;
  const isAdmin = session?.user?.role === "admin";

  const [sets, setSets] = useState<VocabSetItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<VocabStudyTab>("list");
  const [examMode, setExamMode] = useState<VocabExamMode>("worksheet");
  const [progressMap, setProgressMap] = useState<VocabProgressMap>({});

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSet, setEditingSet] = useState<VocabSetItem | null>(null);
  const [shareTarget, setShareTarget] = useState<VocabSetItem | null>(null);

  useEffect(() => {
    if (!queryId) return;
    let ignore = false;
    async function loadProgress() {
      try {
        const res = await fetch(
          `/api/vocab/progress?setId=${encodeURIComponent(queryId!)}`,
          { cache: "no-store" }
        );
        if (res.ok && !ignore) {
          const data = await res.json();
          setProgressMap(data.progress || {});
        }
      } catch {}
    }
    loadProgress();
    return () => {
      ignore = true;
    };
  }, [queryId]);

  const handleToggleMastered = async (entryKey: string, nextMastered: boolean) => {
    if (!queryId || !entryKey) return;
    setProgressMap((prev) => ({
      ...prev,
      [entryKey]: {
        mastered: nextMastered,
        recentResults: prev[entryKey]?.recentResults || [],
      },
    }));
    try {
      const res = await fetch("/api/vocab/progress", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          setId: queryId,
          updates: [{ entryKey, mastered: nextMastered }],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.progress) setProgressMap(data.progress);
      }
    } catch {}
  };

  const handleRecordResults = async (
    results: Array<{ entryKey: string; isCorrect: boolean }>
  ) => {
    if (!queryId || results.length === 0) return;
    setProgressMap((prev) => {
      const next = { ...prev };
      for (const r of results) {
        if (!r.entryKey) continue;
        const cur = next[r.entryKey] || { mastered: false, recentResults: [] };
        next[r.entryKey] = {
          mastered: cur.mastered,
          recentResults: [...cur.recentResults, r.isCorrect].slice(-5),
        };
      }
      return next;
    });
    try {
      const res = await fetch("/api/vocab/progress", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          setId: queryId,
          updates: results.map((r) => ({ entryKey: r.entryKey, result: r.isCorrect })),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.progress) setProgressMap(data.progress);
      }
    } catch {}
  };

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const res = await fetch("/api/vocab/sets");
        if (res.ok && !ignore) {
          const data = await res.json();
          setSets(Array.isArray(data.sets) ? data.sets : []);
        }
      } catch (err) {
        console.error("Failed to fetch vocab sets:", err);
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, []);

  const currentSet = queryId ? sets.find((s) => s._id === queryId) || null : null;

  const handleOpenCreate = () => {
    setEditingSet(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (set: VocabSetItem) => {
    setEditingSet(set);
    setIsFormOpen(true);
  };

  const handleSaved = (saved: VocabSetItem, isEdit: boolean) => {
    if (isEdit) {
      setSets((prev) => prev.map((s) => (s._id === saved._id ? saved : s)));
    } else {
      setSets((prev) => [saved, ...prev]);
    }
  };

  const handleDelete = async (target: VocabSetItem) => {
    const ok = await alertModal.confirm({
      title: "단어장 삭제",
      message: `'${target.title}' 단어장을 영구 삭제하시겠습니까?`,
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
      if (queryId === target._id) router.push("/vocab");
      toast.success("단어장이 삭제되었습니다.");
    } else {
      const err = await res.json().catch(() => ({}));
      toast.error(err.error || "삭제 실패");
    }
  };

  const handleCloneSet = async (target: VocabSetItem) => {
    try {
      const res = await fetch("/api/vocab/sets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "clone", sourceId: target._id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.set) {
        toast.error(data.error || "복사에 실패했습니다.");
        return;
      }
      setSets((prev) => [data.set, ...prev]);
      toast.success(`'${target.title}' 단어장을 내 단어장으로 복사했습니다.`);
      router.push(`/vocab?id=${data.set._id}`);
    } catch {
      toast.error("네트워크 오류");
    }
  };

  const canEditCurrent = Boolean(
    currentSet &&
      ((currentSet.scope === "personal" &&
        (currentSet.ownerEmail === userEmail || currentSet.accessRole === "editor")) ||
        (currentSet.scope === "global" && isAdmin))
  );
  const canShareCurrent = Boolean(
    currentSet && currentSet.scope === "personal" && currentSet.ownerEmail === userEmail
  );
  const canCloneCurrent = Boolean(
    currentSet && (currentSet.scope === "global" || currentSet.isSharedWithMe)
  );

  return (
    <div className="w-full space-y-4 pb-12">
      {!queryId ? (
        <VocabGallery
          sets={sets}
          isLoading={isLoading}
          userEmail={userEmail}
          isAdmin={isAdmin}
          onSelectSet={(id, tab, nextExamMode) => {
            if (tab) setActiveTab(tab);
            if (nextExamMode) setExamMode(nextExamMode);
            router.push(`/vocab?id=${id}`);
          }}
          onCreatePersonal={handleOpenCreate}
          onEditSet={handleOpenEdit}
          onDeleteSet={handleDelete}
          onShareSet={setShareTarget}
        />
      ) : isLoading && !currentSet ? (
        <div className="p-12 text-center bg-surface-container-lowest border border-outline-variant rounded-xl ui-caption text-on-surface-variant">
          단어장을 불러오는 중...
        </div>
      ) : !currentSet ? (
        <div className="p-12 text-center bg-surface-container-lowest border border-outline-variant rounded-xl space-y-3">
          <p className="ui-body text-on-surface">단어장을 찾을 수 없거나 접근 권한이 없습니다.</p>
          <button
            type="button"
            onClick={() => router.push("/vocab")}
            className="ui-button px-4 py-2 rounded-md bg-primary text-on-primary cursor-pointer"
          >
            목록으로 돌아가기
          </button>
        </div>
      ) : (
        <>
          <VocabHeader
            vocabSet={currentSet}
            activeTab={activeTab}
            canEdit={canEditCurrent}
            canShare={canShareCurrent}
            canClone={canCloneCurrent}
            onBack={() => router.push("/vocab")}
            onTabChange={setActiveTab}
            onEditSet={() => handleOpenEdit(currentSet)}
            onShareSet={() => setShareTarget(currentSet)}
            onCloneSet={() => handleCloneSet(currentSet)}
          />

          {activeTab === "list" && (
            <VocabListTab
              key={currentSet._id}
              entries={currentSet.entries}
              progressMap={progressMap}
              onToggleMastered={handleToggleMastered}
            />
          )}
          {activeTab === "flashcard" && (
            <VocabFlashcardTab
              key={currentSet._id}
              entries={currentSet.entries}
              progressMap={progressMap}
              onToggleMastered={handleToggleMastered}
            />
          )}
          {activeTab === "exam" && (
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-surface-container-low border border-outline-variant">
                <button
                  type="button"
                  onClick={() => setExamMode("worksheet")}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                    examMode === "worksheet"
                      ? "bg-primary text-on-primary"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  <FileSpreadsheet size={13} />
                  <span>빈칸 워크시트</span>
                </button>
                <button
                  type="button"
                  onClick={() => setExamMode("quiz")}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                    examMode === "quiz"
                      ? "bg-primary text-on-primary"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  <CheckSquare size={13} />
                  <span>4지선다 시험</span>
                </button>
              </div>

              {examMode === "worksheet" ? (
                <VocabWorksheetTab
                  key={currentSet._id}
                  vocabSet={currentSet}
                  onRecordResults={handleRecordResults}
                />
              ) : (
                <VocabQuizTab
                  key={currentSet._id}
                  entries={currentSet.entries}
                  onRecordResults={handleRecordResults}
                />
              )}
            </div>
          )}
        </>
      )}

      {isFormOpen && (
        <VocabSetFormModal
          key={editingSet?._id || "new-personal"}
          isOpen={isFormOpen}
          editingSet={editingSet}
          scope={editingSet?.scope || "personal"}
          onClose={() => {
            setIsFormOpen(false);
            setEditingSet(null);
          }}
          onSaved={handleSaved}
        />
      )}

      <ShareResourceModal
        isOpen={Boolean(shareTarget)}
        resourceType="vocab"
        resourceKey={shareTarget?._id || ""}
        resourceTitle={shareTarget?.title || ""}
        onClose={() => setShareTarget(null)}
      />
    </div>
  );
}
