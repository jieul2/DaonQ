"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Copy, Loader2, Play, Plus, Share2, Trash2, Users } from "lucide-react";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import { ShareResourceModal } from "@/components/common/ShareResourceModal";
import { PageHeader } from "@/components/common/PageHeader";
import { QuestionFormModal } from "@/components/admin/QuestionFormModal";
import type { PersonalQuestionItem, PersonalQuestionPack } from "./types";
import { PersonalDeckDetail } from "./PersonalDeckDetail";

export function MyQuestionsView() {
  const router = useRouter();
  const [myPacks, setMyPacks] = useState<PersonalQuestionPack[]>([]);
  const [sharedPacks, setSharedPacks] = useState<PersonalQuestionPack[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPackKey, setSelectedPackKey] = useState<string | null>(null);

  const [formState, setFormState] = useState<{
    open: boolean;
    editing: PersonalQuestionItem | null;
    subject: string;
    examType: string;
    ownerEmail?: string;
    nextNumber: number;
  }>({ open: false, editing: null, subject: "", examType: "", nextNumber: 1 });

  const [shareTarget, setShareTarget] = useState<PersonalQuestionPack | null>(null);

  const loadPacks = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/questions/personal", { cache: "no-store" });
      if (!res.ok) {
        toast.error("문제 세트를 불러오지 못했습니다.");
        return;
      }
      const data = await res.json();
      setMyPacks(Array.isArray(data.myPacks) ? data.myPacks : []);
      setSharedPacks(Array.isArray(data.sharedPacks) ? data.sharedPacks : []);
    } catch {
      toast.error("네트워크 오류가 발생했습니다.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    async function init() {
      try {
        const res = await fetch("/api/questions/personal", { cache: "no-store" });
        if (!ignore && res.ok) {
          const data = await res.json();
          setMyPacks(Array.isArray(data.myPacks) ? data.myPacks : []);
          setSharedPacks(Array.isArray(data.sharedPacks) ? data.sharedPacks : []);
        } else if (!ignore) {
          toast.error("문제 세트를 불러오지 못했습니다.");
        }
      } catch {
        if (!ignore) toast.error("네트워크 오류가 발생했습니다.");
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }
    void init();
    return () => {
      ignore = true;
    };
  }, []);

  const allPacks = [...myPacks, ...sharedPacks];
  const activePack = selectedPackKey
    ? allPacks.find((p) => p.packKey === selectedPackKey) || null
    : null;

  const handleStartExam = (pack: PersonalQuestionPack) => {
    const params = new URLSearchParams({
      source: "personal",
      subject: pack.subject,
      examType: pack.examType,
      owner: pack.ownerEmail,
    });
    router.push(`/exam?${params.toString()}`);
  };

  const handleClonePack = async (pack: PersonalQuestionPack) => {
    try {
      const res = await fetch("/api/questions/personal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "clone",
          sourceOwnerEmail: pack.ownerEmail,
          sourceSubject: pack.subject,
          sourceExamType: pack.examType,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "복사에 실패했습니다.");
        return;
      }
      toast.success(
        `'${pack.subject} · ${pack.examType}' (${data.copiedCount}문제)를 내 문제로 복사했습니다.`
      );
      await loadPacks();
    } catch {
      toast.error("네트워크 오류");
    }
  };

  const handleDeletePack = async (pack: PersonalQuestionPack) => {
    const ok = await alertModal.confirm({
      title: "문제 세트 삭제",
      message: `'${pack.subject} · ${pack.examType}' 세트의 모든 문제(${pack.questionCount}문항)와 공유 설정을 삭제하시겠습니까?`,
      confirmText: "삭제",
      cancelText: "취소",
      isDestructive: true,
    });
    if (!ok) return;

    const res = await fetch(
      `/api/questions/personal?subject=${encodeURIComponent(pack.subject)}&examType=${encodeURIComponent(pack.examType)}`,
      { method: "DELETE" }
    );
    if (!res.ok) {
      toast.error("삭제에 실패했습니다.");
      return;
    }
    toast.success("문제 세트를 삭제했습니다.");
    if (selectedPackKey === pack.packKey) setSelectedPackKey(null);
    await loadPacks();
  };

  const handleDeleteQuestion = async (q: PersonalQuestionItem) => {
    const ok = await alertModal.confirm({
      title: "문제 삭제",
      message: `${q.questionNumber}번 문제를 삭제하시겠습니까?`,
      confirmText: "삭제",
      cancelText: "취소",
      isDestructive: true,
    });
    if (!ok) return;

    const res = await fetch(`/api/questions/personal?id=${encodeURIComponent(q._id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      toast.error("문제 삭제 실패");
      return;
    }
    toast.success("문제를 삭제했습니다.");
    await loadPacks();
  };

  const renderPackCard = (pack: PersonalQuestionPack) => {
    const isOwner = pack.relation === "mine";
    return (
      <div
        key={pack.packKey}
        onClick={() => setSelectedPackKey(pack.packKey)}
        className="p-4 rounded-xl bg-surface-container-lowest border border-outline-variant hover:border-primary/50 flex flex-col justify-between gap-3 cursor-pointer transition-colors"
      >
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="ui-badge px-2 py-0.5 rounded bg-surface-container text-primary font-semibold truncate">
              {pack.subject}
            </span>
            <span className="ui-caption font-mono text-on-surface-variant shrink-0">
              {pack.questionCount}문항
            </span>
          </div>
          <h3 className="ui-card-title text-on-surface truncate">{pack.examType}</h3>
          {!isOwner && (
            <p className="text-[11px] text-on-surface-variant flex items-center gap-1">
              <Users size={11} className="text-primary" />
              <span>
                {pack.ownerName}님 공유 · {pack.permission === "editor" ? "편집 가능" : "열람·복사"}
              </span>
            </p>
          )}
        </div>

        <div
          className="pt-2.5 border-t border-outline-variant flex items-center gap-1.5 flex-wrap"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => handleStartExam(pack)}
            className="ui-button inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary text-on-primary text-xs hover:opacity-90 cursor-pointer"
          >
            <Play size={12} />
            <span>풀기</span>
          </button>

          {isOwner ? (
            <>
              <button
                type="button"
                onClick={() => setShareTarget(pack)}
                className="ui-caption inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface cursor-pointer"
              >
                <Share2 size={12} />
                <span>공유</span>
              </button>
              <button
                type="button"
                onClick={() => handleDeletePack(pack)}
                className="p-1.5 ml-auto rounded-lg text-on-surface-variant hover:text-error hover:bg-error/10 cursor-pointer"
                title="세트 삭제"
              >
                <Trash2 size={13} />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => handleClonePack(pack)}
              className="ui-caption inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface cursor-pointer"
            >
              <Copy size={12} />
              <span>내 문제로 복사</span>
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="w-full space-y-5 pb-12 text-on-surface">
      {activePack ? (
        <PersonalDeckDetail
          pack={activePack}
          onBack={() => setSelectedPackKey(null)}
          onStartExam={handleStartExam}
          onShare={setShareTarget}
          onClone={handleClonePack}
          onAddQuestion={(pack) =>
            setFormState({
              open: true,
              editing: null,
              subject: pack.subject,
              examType: pack.examType,
              ownerEmail: pack.ownerEmail,
              nextNumber: Math.max(0, ...pack.questions.map((q) => q.questionNumber || 0)) + 1,
            })
          }
          onEditQuestion={(q) =>
            setFormState({
              open: true,
              editing: q,
              subject: q.subject,
              examType: q.examType,
              ownerEmail: q.ownerEmail,
              nextNumber: q.questionNumber,
            })
          }
          onDeleteQuestion={handleDeleteQuestion}
        />
      ) : (
        <>
          <PageHeader
            title="내 문제 · 공유 문제"
            subtitle="나만의 과목·회차 문제를 직접 만들고, 이메일이나 스터디 그룹으로 자유롭게 주고받으세요."
            actions={
              <>
                <Link
                  href="/exam/subject"
                  className="ui-button px-3 py-2 rounded-lg border border-outline-variant bg-surface-container-low hover:bg-surface-container text-xs text-on-surface shrink-0 whitespace-nowrap"
                >
                  공식 기출문제
                </Link>
                <button
                  type="button"
                  onClick={() =>
                    setFormState({
                      open: true,
                      editing: null,
                      subject: "",
                      examType: "",
                      nextNumber: 1,
                    })
                  }
                  className="ui-button inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-on-primary text-xs hover:opacity-90 cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <Plus size={14} />
                  <span>새 문제 만들기</span>
                </button>
              </>
            }
          />

          {isLoading ? (
            <div className="py-16 text-center">
              <Loader2 size={22} className="animate-spin text-primary mx-auto mb-2" />
              <p className="ui-caption text-on-surface-variant">문제 세트를 불러오는 중...</p>
            </div>
          ) : (
            <>
              <section className="space-y-3">
                <h2 className="ui-section-title text-on-surface flex items-center gap-1.5">
                  <BookOpen size={15} className="text-primary" />
                  <span>내가 만든 문제 세트 ({myPacks.length})</span>
                </h2>
                {myPacks.length === 0 ? (
                  <div className="p-8 text-center rounded-xl bg-surface-container-lowest border border-dashed border-outline-variant space-y-2">
                    <p className="ui-body text-on-surface">아직 직접 만든 문제 세트가 없습니다.</p>
                    <p className="ui-caption text-on-surface-variant">
                      상단의 [새 문제 만들기] 버튼으로 나만의 과목과 회차를 등록해 보세요.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {myPacks.map(renderPackCard)}
                  </div>
                )}
              </section>

              <section className="space-y-3 pt-2">
                <h2 className="ui-section-title text-on-surface flex items-center gap-1.5">
                  <Users size={15} className="text-primary" />
                  <span>공유받은 문제 세트 ({sharedPacks.length})</span>
                </h2>
                {sharedPacks.length === 0 ? (
                  <div className="p-8 text-center rounded-xl bg-surface-container-lowest border border-outline-variant ui-caption text-on-surface-variant">
                    다른 사용자나 스터디 그룹에서 공유받은 문제 세트가 아직 없습니다.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {sharedPacks.map(renderPackCard)}
                  </div>
                )}
              </section>
            </>
          )}
        </>
      )}

      <QuestionFormModal
        isOpen={formState.open}
        apiEndpoint="/api/questions/personal"
        showRevisionOptions={false}
        ownerEmail={formState.ownerEmail}
        initialData={formState.editing}
        defaultSubject={formState.subject}
        defaultExamType={formState.examType}
        defaultQuestionNumber={formState.nextNumber}
        onClose={() => setFormState((prev) => ({ ...prev, open: false, editing: null }))}
        onSuccess={() => {
          void loadPacks();
        }}
      />

      <ShareResourceModal
        isOpen={Boolean(shareTarget)}
        resourceType="question_pack"
        resourceKey={shareTarget?.packKey || ""}
        resourceTitle={shareTarget ? `${shareTarget.subject} · ${shareTarget.examType}` : ""}
        meta={
          shareTarget
            ? {
                subject: shareTarget.subject,
                examType: shareTarget.examType,
                ownerEmail: shareTarget.ownerEmail,
              }
            : undefined
        }
        onClose={() => setShareTarget(null)}
      />
    </div>
  );
}
