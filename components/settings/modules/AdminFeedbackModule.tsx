"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Archive, CheckCircle2, Loader2, MessageSquareText, RefreshCw } from "lucide-react";
import { toast } from "@/lib/toast";
import { QuestionFormModal } from "@/components/admin/QuestionFormModal";
import type { FeedbackCounts, FeedbackItem } from "./feedback/types";
import { FeedbackFilters } from "./feedback/FeedbackFilters";
import { FeedbackCard } from "./feedback/FeedbackCard";

export type { FeedbackItem };

export function AdminFeedbackModule() {
  const [activeTab, setActiveTab] = useState<"active" | "completed" | "all">("active");
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([]);
  const [feedbackStatusFilter, setFeedbackStatusFilter] = useState<string>("ALL");
  const [feedbackTypeFilter, setFeedbackTypeFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [feedbackReplies, setFeedbackReplies] = useState<Record<string, string>>({});
  const [isUpdatingFeedback, setIsUpdatingFeedback] = useState<Record<string, boolean>>({});
  const [isLoadingFeedbacks, setIsLoadingFeedbacks] = useState(true);

  const [counts, setCounts] = useState<FeedbackCounts>({
    activeCount: 0,
    completedCount: 0,
    allCount: 0,
    pendingCount: 0,
    inProgressCount: 0,
    resolvedCount: 0,
  });

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [editingFeedback, setEditingFeedback] = useState<FeedbackItem | null>(null);

  const handleOpenQuestionEditModal = (questionId?: string, fb?: FeedbackItem) => {
    setEditingQuestionId(questionId || null);
    setEditingFeedback(fb || null);
    setIsEditModalOpen(true);
  };

  const fetchFeedbacks = useCallback(async () => {
    setIsLoadingFeedbacks(true);
    try {
      const params = new URLSearchParams();
      params.set("tab", activeTab);
      if (feedbackStatusFilter !== "ALL") params.set("status", feedbackStatusFilter);
      if (feedbackTypeFilter !== "ALL") params.set("type", feedbackTypeFilter);
      if (searchQuery.trim()) params.set("search", searchQuery.trim());

      const res = await fetch(`/api/feedback?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setFeedbacks(data.feedbacks || []);
        setCounts({
          activeCount: data.activeCount || 0,
          completedCount: data.completedCount || 0,
          allCount: data.allCount || 0,
          pendingCount: data.pendingCount || 0,
          inProgressCount: data.inProgressCount || 0,
          resolvedCount: data.resolvedCount || 0,
        });
      }
    } catch {
      toast.error("피드백 목록을 불러오지 못했습니다.");
    } finally {
      setIsLoadingFeedbacks(false);
    }
  }, [activeTab, feedbackStatusFilter, feedbackTypeFilter, searchQuery]);

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const params = new URLSearchParams();
        params.set("tab", activeTab);
        if (feedbackStatusFilter !== "ALL") params.set("status", feedbackStatusFilter);
        if (feedbackTypeFilter !== "ALL") params.set("type", feedbackTypeFilter);
        if (searchQuery.trim()) params.set("search", searchQuery.trim());

        const res = await fetch(`/api/feedback?${params.toString()}`);
        if (res.ok && !ignore) {
          const data = await res.json();
          setFeedbacks(data.feedbacks || []);
          setCounts({
            activeCount: data.activeCount || 0,
            completedCount: data.completedCount || 0,
            allCount: data.allCount || 0,
            pendingCount: data.pendingCount || 0,
            inProgressCount: data.inProgressCount || 0,
            resolvedCount: data.resolvedCount || 0,
          });
        }
      } catch {
        if (!ignore) toast.error("피드백 목록을 불러오지 못했습니다.");
      } finally {
        if (!ignore) setIsLoadingFeedbacks(false);
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, [activeTab, feedbackStatusFilter, feedbackTypeFilter, searchQuery]);

  const handleUpdateFeedbackStatus = async (
    id: string,
    newStatus: FeedbackItem["status"],
    replyText?: string
  ) => {
    setIsUpdatingFeedback((prev) => ({ ...prev, [id]: true }));
    try {
      const res = await fetch("/api/feedback", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          _id: id,
          status: newStatus,
          adminReply: replyText !== undefined ? replyText : feedbackReplies[id],
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const updatedItem: FeedbackItem = data.feedback;

        if (typeof data.pendingCount === "number") {
          setCounts({
            activeCount: data.activeCount ?? 0,
            completedCount: data.completedCount ?? 0,
            allCount: data.allCount ?? 0,
            pendingCount: data.pendingCount ?? 0,
            inProgressCount: data.inProgressCount ?? 0,
            resolvedCount: data.resolvedCount ?? 0,
          });
        }

        if (activeTab === "active" && (newStatus === "resolved" || newStatus === "dismissed")) {
          setFeedbacks((prev) => prev.filter((fb) => fb._id !== id));
          toast.success("해결 완료되어 '완료 보관함'으로 이동되었습니다.");
        } else if (
          activeTab === "completed" &&
          (newStatus === "pending" || newStatus === "in_progress")
        ) {
          setFeedbacks((prev) => prev.filter((fb) => fb._id !== id));
          toast.info("피드백이 접수함으로 다시 이동되었습니다.");
        } else if (feedbackStatusFilter !== "ALL" && newStatus !== feedbackStatusFilter) {
          setFeedbacks((prev) => prev.filter((fb) => fb._id !== id));
          toast.success("피드백 상태 및 답변이 저장되었습니다.");
        } else {
          setFeedbacks((prev) =>
            prev.map((fb) => (fb._id === id ? { ...fb, ...updatedItem } : fb))
          );
          toast.success("피드백 상태 및 답변이 저장되었습니다.");
        }

        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("daonq:notifications-updated"));
        }
      } else {
        const err = await res.json();
        toast.error(err.error || "피드백 처리 실패");
      }
    } catch {
      toast.error("서버 통신 실패");
    } finally {
      setIsUpdatingFeedback((prev) => ({ ...prev, [id]: false }));
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="ui-section-title text-on-surface">피드백 관리 센터</h2>
          <p className="ui-caption text-on-surface-variant">
            미해결 피드백은 접수함에서 처리하고, 해결 완료된 항목은 완료 보관함으로 분리 보관합니다.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchFeedbacks}
          disabled={isLoadingFeedbacks}
          className="px-3 py-1.5 rounded-lg border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface ui-caption font-medium flex items-center gap-1.5 transition-colors cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw size={13} className={isLoadingFeedbacks ? "animate-spin text-primary" : ""} />
          <span>새로고침</span>
        </button>
      </div>

      <FeedbackFilters
        activeTab={activeTab}
        statusFilter={feedbackStatusFilter}
        typeFilter={feedbackTypeFilter}
        searchQuery={searchQuery}
        counts={counts}
        onChangeTab={(tab) => {
          setActiveTab(tab);
          setFeedbackStatusFilter("ALL");
        }}
        onChangeStatus={setFeedbackStatusFilter}
        onChangeType={setFeedbackTypeFilter}
        onChangeSearch={setSearchQuery}
      />

      {isLoadingFeedbacks ? (
        <div className="p-14 text-center bg-surface-container-lowest border border-outline-variant rounded-xl">
          <Loader2 size={24} className="animate-spin text-primary mx-auto mb-2" />
          <p className="ui-caption text-on-surface-variant">
            피드백 데이터를 불러오는 중입니다...
          </p>
        </div>
      ) : feedbacks.length === 0 ? (
        <div className="p-14 text-center bg-surface-container-lowest border border-outline-variant rounded-xl space-y-2">
          {activeTab === "active" ? (
            <>
              <CheckCircle2 size={26} className="mx-auto text-emerald-500" />
              <h3 className="ui-section-title text-on-surface">
                모든 피드백이 처리 완료되었습니다
              </h3>
              <p className="ui-caption text-on-surface-variant max-w-sm mx-auto">
                현재 접수 대기 또는 처리 중인 피드백이 없습니다. 해결된 피드백은 완료 보관함에서 확인할 수 있습니다.
              </p>
            </>
          ) : activeTab === "completed" ? (
            <>
              <Archive size={26} className="mx-auto text-on-surface-variant/60" />
              <h3 className="ui-section-title text-on-surface">보관된 완료 피드백이 없습니다</h3>
              <p className="ui-caption text-on-surface-variant max-w-sm mx-auto">
                피드백 접수함에서 처리가 완료된 건들이 이곳에 보관됩니다.
              </p>
            </>
          ) : (
            <>
              <MessageSquareText size={26} className="mx-auto text-on-surface-variant/60" />
              <h3 className="ui-section-title text-on-surface">
                검색 조건에 맞는 피드백이 없습니다
              </h3>
              <p className="ui-caption text-on-surface-variant">필터나 검색어를 변경해 보세요.</p>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-3.5">
          {feedbacks.map((fb) => {
            const replyInput =
              feedbackReplies[fb._id] !== undefined ? feedbackReplies[fb._id] : fb.adminReply || "";
            return (
              <FeedbackCard
                key={fb._id}
                feedback={fb}
                replyValue={replyInput}
                isUpdating={Boolean(isUpdatingFeedback[fb._id])}
                onReplyChange={(val) =>
                  setFeedbackReplies((prev) => ({ ...prev, [fb._id]: val }))
                }
                onUpdateStatus={handleUpdateFeedbackStatus}
                onEditQuestion={handleOpenQuestionEditModal}
              />
            );
          })}
        </div>
      )}

      <QuestionFormModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        questionId={editingQuestionId}
        feedbackId={editingFeedback?._id}
        defaultSubject={editingFeedback?.subject}
        defaultExamType={editingFeedback?.examType}
        defaultQuestionNumber={editingFeedback?.questionNumber}
        onSuccess={() => {
          fetchFeedbacks();
        }}
        onResolveFeedback={async (fId, reply) => {
          await handleUpdateFeedbackStatus(fId, "resolved", reply);
          fetchFeedbacks();
        }}
      />
    </div>
  );
}
