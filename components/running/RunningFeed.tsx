/* eslint-disable @next/next/no-img-element */
"use client";

import React from "react";
import {
  Activity,
  Calendar,
  ChevronDown,
  ChevronUp,
  CloudSun,
  Heart,
  MapPin,
  MessageSquareText,
  Trash2,
} from "lucide-react";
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
  return (
    <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 sm:p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <h2 className="ui-section-title text-on-surface">기록 피드</h2>
          <span className="ui-caption text-on-surface-variant font-mono">{logs.length}개</span>
        </div>
      </div>

      {isLoading ? (
        <div className="py-16 text-center text-on-surface-variant ui-caption">
          기록을 불러오는 중입니다...
        </div>
      ) : logs.length === 0 ? (
        <div className="py-16 text-center text-on-surface-variant">
          <Activity className="w-10 h-10 mx-auto mb-2 opacity-30 text-primary" />
          <p className="ui-empty-state">아직 등록된 러닝 기록이 없습니다.</p>
          <p className="ui-caption text-on-surface-variant/70 mt-1">
            오늘 첫 러닝을 달리고 인증 사진과 함께 기록을 남겨보세요.
          </p>
          <button
            type="button"
            onClick={onOpenAddModal}
            className="mt-4 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold cursor-pointer hover:opacity-90 transition-opacity"
          >
            첫 러닝 기록하기
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 w-full">
          {logs.map((log) => {
            const isExpanded = expandedFeedbackId === log._id;
            const dateObj = new Date(log.date);
            const formattedDate = `${dateObj.getFullYear()}.${String(
              dateObj.getMonth() + 1
            ).padStart(2, "0")}.${String(dateObj.getDate()).padStart(2, "0")}`;

            return (
              <div
                key={log._id}
                className="bg-surface-container-low border border-outline-variant rounded-xl p-4 flex flex-col justify-between hover:border-primary/40 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-outline-variant/60">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-on-surface-variant" />
                      <span className="text-xs font-semibold text-on-surface">{formattedDate}</span>
                      {log.weather && (
                        <span className="flex items-center gap-1 text-[11px] text-on-surface-variant bg-surface-container px-2 py-0.5 rounded-md">
                          <CloudSun className="w-3 h-3 text-amber-500" />
                          {log.weather}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteLog(log._id)}
                      className="p-1 rounded-lg text-on-surface-variant hover:text-error hover:bg-surface-container transition-colors cursor-pointer"
                      title="기록 삭제"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-4 gap-2 my-3 text-center py-2 bg-surface-container-lowest rounded-lg border border-outline-variant/50">
                    <div>
                      <div className="text-[10px] text-on-surface-variant font-medium">거리</div>
                      <div className="text-sm font-bold text-primary font-mono tabular-nums">
                        {log.distanceKm} <span className="text-[9px] font-normal">km</span>
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-on-surface-variant font-medium">시간</div>
                      <div className="text-sm font-bold text-on-surface font-mono tabular-nums">
                        {log.durationMinutes} <span className="text-[9px] font-normal">분</span>
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-on-surface-variant font-medium">페이스</div>
                      <div className="text-sm font-bold text-amber-600 dark:text-amber-400 font-mono tabular-nums">
                        {log.pace}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-on-surface-variant font-medium">칼로리</div>
                      <div className="text-sm font-bold text-rose-500 font-mono tabular-nums">
                        {log.calories} <span className="text-[9px] font-normal">kcal</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 flex-wrap text-xs text-on-surface-variant mb-2">
                    {log.location && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-primary" />
                        {log.location}
                      </span>
                    )}
                    {log.heartRateAvg && log.heartRateAvg > 0 ? (
                      <span className="flex items-center gap-1 text-rose-500">
                        <Heart className="w-3 h-3 fill-rose-500/20" />
                        {log.heartRateAvg} bpm
                      </span>
                    ) : null}
                    {log.shoes && (
                      <span className="text-[11px] bg-surface-container px-2 py-0.5 rounded-md">
                        {log.shoes}
                      </span>
                    )}
                  </div>

                  {log.proofImageUrl && (
                    <div className="my-2.5 rounded-lg overflow-hidden border border-outline-variant/60 max-h-48 bg-surface-container">
                      <img
                        src={log.proofImageUrl}
                        alt="러닝 인증 사진"
                        className="w-full h-40 object-cover"
                      />
                    </div>
                  )}

                  {log.memo && (
                    <p className="ui-body text-xs text-on-surface/90 bg-surface-container-lowest p-2.5 rounded-lg border border-outline-variant/50 my-2">
                      {log.memo}
                    </p>
                  )}
                </div>

                {log.aiFeedback && (
                  <div className="mt-3 pt-2.5 border-t border-outline-variant/60">
                    <button
                      type="button"
                      onClick={() => onToggleFeedback(log._id)}
                      className="w-full flex items-center justify-between text-xs text-primary font-semibold hover:underline cursor-pointer py-1"
                    >
                      <span className="flex items-center gap-1.5">
                        <MessageSquareText className="w-3.5 h-3.5 text-primary" />
                        코치 피드백 {isExpanded ? "접기" : "보기"}
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>

                    {isExpanded && (
                      <div className="mt-2 p-3 rounded-lg bg-primary/5 border border-primary/20 text-xs text-on-surface whitespace-pre-line leading-relaxed">
                        {log.aiFeedback}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
