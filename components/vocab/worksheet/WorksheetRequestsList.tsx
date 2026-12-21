"use client";

import React from "react";

export interface MyOcrRequestItem {
  _id: string;
  sheetCode?: string | null;
  mode: "cells" | "sheet";
  status: "pending" | "approved" | "rejected";
  rejectReason?: string;
  ocrResult?: { correct?: number; total?: number; accuracy?: number } | null;
  createdAt: string;
}

interface WorksheetRequestsListProps {
  requests: MyOcrRequestItem[];
}

export function WorksheetRequestsList({ requests }: WorksheetRequestsListProps) {
  if (requests.length === 0) return null;

  return (
    <div className="rounded-xl border border-outline-variant bg-surface-container-lowest overflow-hidden">
      <div className="px-4 py-2.5 border-b border-outline-variant text-xs font-semibold text-on-surface">
        AI 채점 요청 현황 ({requests.length}건)
      </div>
      <div className="divide-y divide-outline-variant">
        {requests.map((reqItem) => (
          <div
            key={reqItem._id}
            className="flex items-center justify-between gap-2 text-xs px-4 py-2.5 flex-wrap"
          >
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-primary font-semibold">
                {reqItem.sheetCode || "코드 미지정"}
              </span>
              <span className="text-on-surface-variant">
                {reqItem.mode === "sheet" ? "답안지 업로드" : "손글씨 캔버스"}
              </span>
              <span className="text-[11px] text-on-surface-variant">
                {new Date(reqItem.createdAt).toLocaleString()}
              </span>
            </div>
            <div>
              {reqItem.status === "pending" && (
                <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                  관리자 승인 대기
                </span>
              )}
              {reqItem.status === "approved" && (
                <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                  승인 완료
                  {reqItem.ocrResult?.total !== undefined
                    ? ` (${reqItem.ocrResult.correct}/${reqItem.ocrResult.total})`
                    : ""}
                </span>
              )}
              {reqItem.status === "rejected" && (
                <span className="text-[11px] font-medium text-red-600 dark:text-red-400">
                  거부됨{reqItem.rejectReason ? `: ${reqItem.rejectReason}` : ""}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
