"use client";

import { useState, useEffect, type FormEvent } from "react";
import { AlertCircle, X, Send } from "lucide-react";
import { QuestionItem } from "@/lib/questionsClient";
import { alertModal } from "@/lib/alert";
import { toast } from "@/lib/toast";

interface ExamErrorReportModalProps {
  question: QuestionItem | null;
  userEmail?: string | null;
  onClose: () => void;
}

/**
 * 기출문제 오류 신고 모달 (브라우저 기본 prompt() 대체)
 */
export function ExamErrorReportModal({
  question,
  userEmail,
  onClose,
}: ExamErrorReportModalProps) {
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!question) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [question, isSubmitting, onClose]);

  if (!question) return null;

  const handleClose = () => {
    if (isSubmitting) return;
    setReason("");
    onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = reason.trim();
    if (!trimmed) {
      toast.warning("신고 사유를 입력해주세요.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: question._id,
          subject: question.subject,
          examType: question.examType,
          questionNumber: question.questionNumber,
          questionText: question.title,
          userEmail: userEmail || "anonymous",
          reportReason: trimmed,
        }),
      });

      if (res.ok) {
        setReason("");
        onClose();
        alertModal.success(
          "관리자에게 문제 오류 신고가 접수되었습니다. 검토 후 신속히 반영하겠습니다.",
          "신고 접수 완료",
        );
      } else {
        alertModal.error("신고 접수 중 오류가 발생했습니다.");
      }
    } catch (err) {
      console.error(err);
      alertModal.error("서버 통신 중 오류가 발생했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150"
      onClick={handleClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-surface-container-lowest border border-outline-variant rounded-lg shadow-lg overflow-hidden"
      >
        {/* 헤더 */}
        <div className="px-5 py-4 border-b border-outline-variant bg-surface-container-low flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-error/10 text-error flex items-center justify-center shrink-0">
              <AlertCircle size={16} />
            </div>
            <div className="min-w-0">
              <h3 className="ui-card-title font-bold text-on-surface">문제 오류 신고</h3>
              <p className="ui-caption text-on-surface-variant truncate">
                {question.examType} · {question.subject} #{question.questionNumber}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer disabled:opacity-50"
            aria-label="닫기"
          >
            <X size={18} />
          </button>
        </div>

        {/* 본문 */}
        <div className="p-5 space-y-3">
          <label
            htmlFor="exam-error-report-reason"
            className="block ui-caption font-semibold text-on-surface"
          >
            어떤 부분이 잘못되었나요?
          </label>
          <textarea
            id="exam-error-report-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={4}
            autoFocus
            disabled={isSubmitting}
            placeholder="예: 정답이 틀렸어요, 오탈자가 있어요, 해설 보완이 필요해요"
            className="w-full bg-surface-container-low border border-outline-variant rounded-xl px-3.5 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus:border-primary resize-none disabled:opacity-60"
          />
        </div>

        {/* 푸터 */}
        <div className="px-5 py-3.5 border-t border-outline-variant bg-surface-container-low flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface ui-button font-medium transition-colors cursor-pointer disabled:opacity-50"
          >
            취소
          </button>
          <button
            type="submit"
            disabled={isSubmitting || !reason.trim()}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-error hover:opacity-90 disabled:bg-surface-container-high disabled:text-on-surface-variant disabled:opacity-70 text-on-error ui-button font-bold transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <Send size={14} />
            <span>{isSubmitting ? "접수 중..." : "신고 접수"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
