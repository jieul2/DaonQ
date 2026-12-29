"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, XCircle, Eye, Loader2, Trash2, X } from "lucide-react";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";

interface OcrRequestSummary {
  _id: string;
  userEmail: string;
  userName: string;
  setTitle: string;
  sheetCode?: string | null;
  mode: "cells" | "sheet";
  expectedCount?: number;
  fileName?: string | null;
  mimeType?: string | null;
  status: "pending" | "approved" | "rejected";
  rejectReason?: string;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  ocrResult?: {
    provider?: string;
    correct?: number;
    total?: number;
    accuracy?: number;
  } | null;
  createdAt: string;
}

interface OcrRequestDetail extends OcrRequestSummary {
  fileDataUrl?: string | null;
  cells?: Array<{ index: number; answerSide: "term" | "meaning"; imageDataUrl: string }>;
}

interface AdminVocabOcrPanelProps {
  onPendingCountChange?: (count: number) => void;
}

export function AdminVocabOcrPanel({ onPendingCountChange }: AdminVocabOcrPanelProps) {
  const [requests, setRequests] = useState<OcrRequestSummary[]>([]);
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "approved" | "rejected">(
    "all"
  );
  const [isLoading, setIsLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<OcrRequestDetail | null>(null);
  const [rejectTargetId, setRejectTargetId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const qs = statusFilter === "all" ? "" : `&status=${statusFilter}`;
        const res = await fetch(`/api/vocab/ocr-requests?mode=admin${qs}`, {
          cache: "no-store",
        });
        if (res.ok && !ignore) {
          const data = await res.json();
          setRequests(Array.isArray(data.requests) ? data.requests : []);
          if (typeof data.pendingCount === "number") {
            onPendingCountChange?.(data.pendingCount);
          }
        }
      } catch (err) {
        console.error("Failed to fetch OCR requests:", err);
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, [statusFilter, onPendingCountChange]);

  const notifyUpdate = (pendingCount?: number) => {
    if (typeof pendingCount === "number") {
      onPendingCountChange?.(pendingCount);
    }
    window.dispatchEvent(new CustomEvent("daonq:vocab-ocr-updated"));
  };

  const handleOpenPreview = async (id: string) => {
    try {
      const res = await fetch(`/api/vocab/ocr-requests?id=${encodeURIComponent(id)}`);
      const data = await res.json();
      if (res.ok && data.request) {
        setPreviewDoc(data.request as OcrRequestDetail);
      } else {
        toast.error(data.error || "요청 상세 조회 실패");
      }
    } catch {
      toast.error("네트워크 오류");
    }
  };

  const handleApprove = async (reqItem: OcrRequestSummary) => {
    const ok = await alertModal.confirm({
      title: "AI 채점 승인",
      message: `${reqItem.userName}님의 '${reqItem.setTitle}' AI 채점 요청을 승인하고 즉시 판독·채점을 실행하시겠습니까?`,
      confirmText: "승인 및 실행",
      cancelText: "취소",
    });
    if (!ok) return;

    setProcessingId(reqItem._id);
    try {
      const res = await fetch("/api/vocab/ocr-requests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ _id: reqItem._id, action: "approve" }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "승인/AI 채점 실행에 실패했습니다.");
        return;
      }
      setRequests((prev) =>
        prev.map((r) => (r._id === reqItem._id ? { ...r, ...data.request } : r))
      );
      if (previewDoc?._id === reqItem._id) setPreviewDoc(null);
      notifyUpdate(data.pendingCount);
      toast.success(
        data.request?.ocrResult?.total
          ? `승인 및 채점 완료 (${data.request.ocrResult.correct}/${data.request.ocrResult.total})`
          : "승인 및 AI 판독 완료"
      );
    } catch {
      toast.error("네트워크 오류");
    } finally {
      setProcessingId(null);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectTargetId) return;
    setProcessingId(rejectTargetId);
    try {
      const res = await fetch("/api/vocab/ocr-requests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          _id: rejectTargetId,
          action: "reject",
          rejectReason: rejectReason.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "거부 처리 실패");
        return;
      }
      setRequests((prev) =>
        prev.map((r) => (r._id === rejectTargetId ? { ...r, ...data.request } : r))
      );
      if (previewDoc?._id === rejectTargetId) setPreviewDoc(null);
      setRejectTargetId(null);
      setRejectReason("");
      notifyUpdate(data.pendingCount);
      toast.info("AI 채점 요청을 거부했습니다.");
    } catch {
      toast.error("네트워크 오류");
    } finally {
      setProcessingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    const ok = await alertModal.confirm({
      title: "요청 기록 삭제",
      message: "이 AI 채점 요청 기록을 삭제하시겠습니까?",
      confirmText: "삭제",
      cancelText: "취소",
      isDestructive: true,
    });
    if (!ok) return;
    const res = await fetch(`/api/vocab/ocr-requests?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setRequests((prev) => prev.filter((r) => r._id !== id));
      notifyUpdate();
      toast.success("삭제했습니다.");
    }
  };

  const statusBadge = (status: OcrRequestSummary["status"]) => {
    if (status === "approved") {
      return (
        <span className="ui-badge px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
          승인 완료
        </span>
      );
    }
    if (status === "rejected") {
      return (
        <span className="ui-badge px-2 py-0.5 rounded bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/30">
          거부됨
        </span>
      );
    }
    return (
      <span className="ui-badge px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
        승인 대기
      </span>
    );
  };

  useEffect(() => {
    if (!rejectTargetId && !previewDoc) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (rejectTargetId) setRejectTargetId(null);
        else if (previewDoc) setPreviewDoc(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [rejectTargetId, previewDoc]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4 border-b border-outline-variant overflow-x-auto no-scrollbar scrollbar-none">
        {[
          { id: "all", label: "전체" },
          { id: "pending", label: "승인 대기" },
          { id: "approved", label: "승인 완료" },
          { id: "rejected", label: "거부됨" },
        ].map((tab) => {
          const active = statusFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id as "all" | "pending" | "approved" | "rejected")}
              className={`relative pb-2.5 text-xs font-medium cursor-pointer shrink-0 transition-colors ${
                active
                  ? "text-primary font-semibold"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {tab.label}
              {active && (
                <span className="absolute left-0 right-0 bottom-0 h-0.5 bg-primary rounded-full" />
              )}
            </button>
          );
        })}
      </div>

      <div className="border-y border-outline-variant bg-surface-container-lowest overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-outline-variant text-on-surface-variant">
              <th className="py-2.5 px-3 font-medium">요청자</th>
              <th className="py-2.5 px-3 font-medium">단어장 / 코드</th>
              <th className="py-2.5 px-3 font-medium">유형</th>
              <th className="py-2.5 px-3 font-medium">상태 / 결과</th>
              <th className="py-2.5 px-3 font-medium text-right">처리</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/70">
            {isLoading ? (
              <tr>
                <td colSpan={5} className="py-10 text-center ui-caption text-on-surface-variant">
                  불러오는 중...
                </td>
              </tr>
            ) : requests.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 text-center ui-caption text-on-surface-variant">
                  AI 채점 요청 내역이 없습니다.
                </td>
              </tr>
            ) : (
              requests.map((r) => (
                <tr key={r._id} className="hover:bg-surface-container-low/60 transition-colors">
                  <td className="py-2.5 px-3">
                    <div className="font-medium text-on-surface">{r.userName}</div>
                    <div className="text-[11px] text-on-surface-variant">{r.userEmail}</div>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-medium text-on-surface">{r.setTitle}</div>
                    <div className="text-[11px] tabular-nums text-on-surface-variant">
                      {r.sheetCode || "코드 미지정"} · {new Date(r.createdAt).toLocaleString("ko-KR")}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-on-surface-variant tabular-nums">
                    {r.mode === "sheet" ? "답안지 업로드" : `손글씨 칸 (${r.expectedCount || 0}개)`}
                  </td>
                  <td className="py-2.5 px-3 space-y-1">
                    {statusBadge(r.status)}
                    {r.status === "approved" && r.ocrResult?.total !== undefined && (
                      <div className="text-[11px] tabular-nums text-on-surface">
                        {r.ocrResult.correct}/{r.ocrResult.total} ({r.ocrResult.accuracy}%)
                      </div>
                    )}
                    {r.status === "rejected" && r.rejectReason && (
                      <div className="text-[11px] text-red-600 dark:text-red-400">
                        사유: {r.rejectReason}
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-right whitespace-nowrap space-x-1">
                    <button
                      type="button"
                      onClick={() => handleOpenPreview(r._id)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-outline-variant hover:bg-surface-container-low text-on-surface cursor-pointer"
                    >
                      <Eye size={12} />
                      <span>확인</span>
                    </button>
                    {r.status === "pending" && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleApprove(r)}
                          disabled={processingId === r._id}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer disabled:opacity-60"
                        >
                          {processingId === r._id ? (
                            <Loader2 size={12} className="animate-spin" />
                          ) : (
                            <CheckCircle2 size={12} />
                          )}
                          <span>승인</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRejectTargetId(r._id);
                            setRejectReason("");
                          }}
                          disabled={processingId === r._id}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer"
                        >
                          <XCircle size={12} />
                          <span>거부</span>
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(r._id)}
                      className="p-1 rounded-md text-on-surface-variant hover:text-destructive cursor-pointer align-middle"
                      title="기록 삭제"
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

      {/* 거부 사유 입력 모달 */}
      {rejectTargetId && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setRejectTargetId(null);
          }}
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm bg-surface-container-lowest border border-outline-variant rounded-lg p-5 space-y-3">
            <h3 className="ui-card-title text-on-surface">AI 채점 요청 거부</h3>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={3}
              placeholder="거부 사유를 입력하세요 (선택)"
              className="w-full p-2.5 rounded-md bg-surface-container-low border border-outline-variant text-xs text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus:border-primary resize-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTargetId(null)}
                className="ui-button px-3 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleConfirmReject}
                disabled={processingId === rejectTargetId}
                className="ui-button px-3.5 py-1.5 rounded-md bg-destructive text-white hover:opacity-90 cursor-pointer disabled:opacity-60"
              >
                거부 확정
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 요청 이미지/PDF 미리보기 모달 */}
      {previewDoc && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewDoc(null);
          }}
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-3xl bg-surface-container-lowest border border-outline-variant rounded-lg p-5 space-y-4 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-outline-variant pb-3 shrink-0">
              <div>
                <h3 className="ui-section-title text-on-surface">{previewDoc.setTitle}</h3>
                <p className="ui-caption text-on-surface-variant">
                  {previewDoc.userName} ({previewDoc.userEmail}) · {previewDoc.sheetCode || "코드 미지정"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="p-1.5 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low cursor-pointer"
                aria-label="닫기"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3">
              {previewDoc.mode === "sheet" && previewDoc.fileDataUrl ? (
                previewDoc.mimeType === "application/pdf" ? (
                  <iframe
                    src={previewDoc.fileDataUrl}
                    title="요청 PDF 미리보기"
                    className="w-full h-[520px] rounded-md border border-outline-variant bg-white"
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewDoc.fileDataUrl}
                    alt="요청 답안지 미리보기"
                    className="w-full h-auto rounded-md border border-outline-variant bg-white"
                  />
                )
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(previewDoc.cells || []).map((cell) => (
                    <div
                      key={cell.index}
                      className="p-2.5 rounded-md border border-outline-variant bg-surface-container-low space-y-1.5"
                    >
                      <div className="text-[11px] tabular-nums text-on-surface-variant">
                        #{cell.index} ({cell.answerSide === "term" ? "영어" : "뜻"})
                      </div>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={cell.imageDataUrl}
                        alt={`손글씨 ${cell.index}번`}
                        className="w-full rounded border border-outline-variant bg-white"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {previewDoc.status === "pending" && (
              <div className="flex justify-end gap-2 pt-3 border-t border-outline-variant shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setRejectTargetId(previewDoc._id);
                    setRejectReason("");
                  }}
                  className="ui-button px-3.5 py-2 rounded-md border border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer"
                >
                  거부
                </button>
                <button
                  type="button"
                  onClick={() => handleApprove(previewDoc)}
                  disabled={processingId === previewDoc._id}
                  className="ui-button px-4 py-2 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer disabled:opacity-60"
                >
                  승인 및 AI 채점 실행
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
