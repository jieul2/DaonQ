"use client";

import React, { useState, useEffect, useCallback } from "react";
import { RefreshCw, Loader2 } from "lucide-react";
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
          toast.success("완료 보관함으로 이동했습니다.");
        } else if (
          activeTab === "completed" &&
          (newStatus === "pending" || newStatus === "in_progress")
        ) {
          setFeedbacks((prev) => prev.filter((fb) => fb._id !== id));
          toast.info("접수함으로 복원했습니다.");
        } else if (feedbackStatusFilter !== "ALL" && newStatus !== feedbackStatusFilter) {
          setFeedbacks((prev) => prev.filter((fb) => fb._id !== id));
          toast.success("저장했습니다.");
        } else {
          setFeedbacks((prev) =>
            prev.map((fb) => (fb._id === id ? { ...fb, ...updatedItem } : fb))
          );
          toast.success("저장했습니다.");
        }

        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("daonq:notifications-updated"));
        }
      } else {
        const err = await res.json();
        toast.error(err.error || "처리 실패");
      }
    } catch {
      toast.error("서버 통신 실패");
    } finally {
      setIsUpdatingFeedback((prev) => ({ ...prev, [id]: false }));
    }
  };

  return (
    <div className="w-full space-y-4">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-outline-variant">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="ui-section-title text-on-surface">피드백 접수함</h2>
          <span className="text-xs text-on-surface-variant tabular-nums">
            대기 {counts.pendingCount} · 처리 중 {counts.inProgressCount}
          </span>
        </div>

        <button
          type="button"
          onClick={fetchFeedbacks}
          disabled={isLoadingFeedbacks}
          className="ui-button inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface cursor-pointer shrink-0"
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
        <div className="py-14 flex items-center justify-center gap-2 text-xs text-on-surface-variant">
          <Loader2 size={16} className="animate-spin text-primary" />
          <span>불러오는 중...</span>
        </div>
      ) : feedbacks.length === 0 ? (
        <div className="py-14 text-center rounded-lg border border-dashed border-outline-variant text-xs text-on-surface-variant">
          {activeTab === "active"
            ? "처리할 피드백이 없습니다."
            : activeTab === "completed"
            ? "완료 보관함에 항목이 없습니다."
            : "조건에 맞는 피드백이 없습니다."}
        </div>
      ) : (
        <div className="rounded-lg border border-outline-variant bg-surface-container-lowest divide-y divide-outline-variant overflow-hidden">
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
