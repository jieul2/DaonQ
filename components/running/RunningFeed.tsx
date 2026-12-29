/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useState } from "react";
import {
  Activity,
  ChevronDown,
  ChevronUp,
  CloudSun,
  Heart,
  MapPin,
  MessageSquareText,
  Trash2,
} from "lucide-react";
import { Pagination } from "@/components/common/Pagination";
import type { RunningLogItem } from "./types";

interface RunningFeedProps {
  logs: RunningLogItem[];
  isLoading: boolean;
  expandedFeedbackId: string | null;
  onToggleFeedback: (id: string) => void;
  onDeleteLog: (id: string) => void;
  onOpenAddModal: () => void;
}

export function RunningFeed({
  logs,
  isLoading,
  expandedFeedbackId,
  onToggleFeedback,
  onDeleteLog,
  onOpenAddModal,
}: RunningFeedProps) {
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;
  const safePage = Math.min(page, Math.max(1, Math.ceil(logs.length / PAGE_SIZE)));
  const pagedLogs = logs.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <section className="space-y-3">
      <div className="flex items-baseline gap-2 pb-2 border-b border-outline-variant">
        <h2 className="ui-section-title text-on-surface">기록 목록</h2>
        <span className="text-xs text-on-surface-variant tabular-nums">{logs.length}건</span>
      </div>

      {isLoading ? (
        <div className="py-12 text-center text-on-surface-variant text-xs">
          기록을 불러오는 중입니다.
        </div>
      ) : logs.length === 0 ? (
        <div className="py-14 text-center space-y-2 border border-dashed border-outline-variant rounded-lg">
          <Activity className="w-7 h-7 mx-auto text-on-surface-variant/40" />
          <p className="text-sm font-medium text-on-surface">등록된 러닝 기록이 없습니다</p>
          <p className="text-xs text-on-surface-variant">거리, 시간, 페이스를 추가해 기록을 시작하세요.</p>
          <button
            type="button"
            onClick={onOpenAddModal}
            className="mt-2 px-3.5 py-1.5 rounded-md bg-primary text-on-primary text-xs font-semibold cursor-pointer hover:opacity-90 transition-opacity"
          >
            러닝 기록 추가
          </button>
        </div>
      ) : (
        <div className="divide-y divide-outline-variant border-b border-outline-variant">
          {pagedLogs.map((log) => {
            const isExpanded = expandedFeedbackId === log._id;
            const d = new Date(log.date);
            const formattedDate = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;

            return (
              <article key={log._id} className="py-4 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
                    {log.proofImageUrl && (
                      <img
                        src={log.proofImageUrl}
                        alt="러닝 인증 사진"
                        className="w-16 h-16 rounded-md object-cover border border-outline-variant shrink-0 bg-surface-container-low"
                      />
                    )}

                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-on-surface-variant">
                        <span className="font-semibold text-on-surface tabular-nums">
                          {formattedDate}
                        </span>
                        {log.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin size={12} />
                            {log.location}
                          </span>
                        )}
                        {log.weather && (
                          <span className="inline-flex items-center gap-1">
                            <CloudSun size={12} />
                            {log.weather}
                          </span>
                        )}
                        {log.shoes && <span>{log.shoes}</span>}
                      </div>

                      <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1 tabular-nums">
                        <span className="text-base font-bold text-on-surface">
                          {log.distanceKm}
                          <span className="text-xs font-normal text-on-surface-variant ml-0.5">km</span>
                        </span>
                        <span className="text-sm text-on-surface">
                          {log.durationMinutes}
                          <span className="text-xs text-on-surface-variant ml-0.5">분</span>
                        </span>
                        <span className="text-sm text-primary font-semibold">
                          {log.pace}
                          <span className="text-xs font-normal text-on-surface-variant ml-0.5">/km</span>
                        </span>
                        <span className="text-xs text-on-surface-variant">
                          {log.calories.toLocaleString()} kcal
                        </span>
                        {log.heartRateAvg && log.heartRateAvg > 0 ? (
                          <span className="inline-flex items-center gap-1 text-xs text-on-surface-variant">
                            <Heart size={11} className="text-rose-500" />
                            {log.heartRateAvg} bpm
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                    {log.aiFeedback && (
                      <button
                        type="button"
                        onClick={() => onToggleFeedback(log._id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-xs font-medium text-on-surface cursor-pointer transition-colors"
                      >
                        <MessageSquareText size={12} className="text-primary" />
                        <span>피드백</span>
                        {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onDeleteLog(log._id)}
                      className="p-1.5 rounded-md text-on-surface-variant hover:text-error hover:bg-error-container/60 transition-colors cursor-pointer"
                      title="기록 삭제"
                      aria-label="러닝 기록 삭제"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {log.memo && (
                  <p className="text-xs text-on-surface-variant leading-relaxed max-w-3xl">
                    {log.memo}
                  </p>
                )}

                {log.aiFeedback && isExpanded && (
                  <div className="pl-3.5 border-l-2 border-primary/50 text-xs text-on-surface leading-relaxed whitespace-pre-line max-w-3xl">
                    {log.aiFeedback}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <Pagination
        currentPage={safePage}
        totalItems={logs.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />
    </section>
  );
}
