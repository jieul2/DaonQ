"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Activity, MessageSquareText, Plus } from "lucide-react";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import type { RunningLogItem, RunningStats } from "./types";
import { RunningFeed } from "./RunningFeed";
import { RunningAddModal } from "./modals/RunningAddModal";
import { RunningSyncModal } from "./modals/RunningSyncModal";

export function RunningView() {
  const [logs, setLogs] = useState<RunningLogItem[]>([]);
  const [stats, setStats] = useState<RunningStats>({
    totalRuns: 0,
    totalDistanceKm: 0,
    totalDurationMinutes: 0,
    totalCalories: 0,
    avgPace: "-",
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [expandedFeedbackId, setExpandedFeedbackId] = useState<string | null>(null);

  const fetchLogs = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await fetch("/api/running");
      if (res.ok) {
        const data = await res.json();
        setLogs(data.logs || []);
        if (data.stats) setStats(data.stats);
      }
    } catch {
      toast.error("러닝 기록을 불러오는 데 실패했습니다.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    async function loadRunningLogs() {
      try {
        setIsLoading(true);
        const res = await fetch("/api/running");
        if (res.ok && !ignore) {
          const data = await res.json();
          setLogs(data.logs || []);
          if (data.stats) setStats(data.stats);
        }
      } catch {
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }
    loadRunningLogs();
    return () => {
      ignore = true;
    };
  }, []);

  const handleDeleteLog = async (id: string) => {
    const ok = await alertModal.confirm({
      title: "러닝 기록 삭제",
      message: "정말 이 러닝 기록을 삭제하시겠습니까?",
      confirmText: "삭제",
      cancelText: "취소",
      isDestructive: true,
    });
    if (!ok) return;

    try {
      const res = await fetch(`/api/running?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("러닝 기록이 삭제되었습니다.");
        fetchLogs();
      } else {
        toast.error("삭제 실패");
      }
    } catch {
      toast.error("서버 통신 오류");
    }
  };

  const latestFeedback = logs.length > 0 && logs[0].aiFeedback ? logs[0].aiFeedback : null;

  return (
    <div className="w-full space-y-5 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-outline-variant pb-4">
        <div className="min-w-0 flex-1 w-full space-y-0.5">
          <h1 className="ui-page-title text-on-surface break-keep">러닝 기록</h1>
          <p className="ui-page-subtitle break-keep text-xs sm:text-sm text-on-surface-variant line-clamp-2 md:line-clamp-none">
            거리, 시간, 페이스를 기록하고 맞춤 피드백과 함께 러닝 습관을 관리하세요.
          </p>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar scrollbar-none flex-nowrap py-1 max-w-full w-full md:w-auto md:shrink-0">
          <button
            type="button"
            onClick={() => setIsSyncModalOpen(true)}
            className="ui-button flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant hover:bg-surface-container-low text-on-surface cursor-pointer shrink-0 whitespace-nowrap transition-colors"
          >
            <Activity className="w-4 h-4 text-on-surface-variant shrink-0" />
            <span>자동 연동 안내</span>
          </button>
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="ui-button flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary text-on-primary hover:opacity-90 transition-opacity cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>러닝 기록 추가</span>
          </button>
        </div>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-outline-variant overflow-hidden">
        <div className="p-4 space-y-1">
          <span className="ui-caption text-on-surface-variant">누적 거리</span>
          <div className="text-xl font-bold text-on-surface font-mono tabular-nums">
            {stats.totalDistanceKm}{" "}
            <span className="text-xs font-normal text-on-surface-variant font-sans">km</span>
          </div>
          <div className="text-[11px] text-on-surface-variant">총 {stats.totalRuns}회</div>
        </div>

        <div className="p-4 space-y-1 border-l border-outline-variant lg:border-l-0">
          <span className="ui-caption text-on-surface-variant">평균 페이스</span>
          <div className="text-xl font-bold text-on-surface font-mono tabular-nums">
            {stats.avgPace}{" "}
            <span className="text-xs font-normal text-on-surface-variant font-sans">/km</span>
          </div>
          <div className="text-[11px] text-on-surface-variant">지속 유산소 페이스</div>
        </div>

        <div className="p-4 space-y-1">
          <span className="ui-caption text-on-surface-variant">총 시간</span>
          <div className="text-xl font-bold text-on-surface font-mono tabular-nums">
            {stats.totalDurationMinutes}{" "}
            <span className="text-xs font-normal text-on-surface-variant font-sans">분</span>
          </div>
          <div className="text-[11px] text-on-surface-variant">
            약 {(stats.totalDurationMinutes / 60).toFixed(1)}시간
          </div>
        </div>

        <div className="p-4 space-y-1 border-l border-outline-variant lg:border-l-0">
          <span className="ui-caption text-on-surface-variant">소모 칼로리</span>
          <div className="text-xl font-bold text-on-surface font-mono tabular-nums">
            {stats.totalCalories.toLocaleString()}{" "}
            <span className="text-xs font-normal text-on-surface-variant font-sans">kcal</span>
          </div>
          <div className="text-[11px] text-on-surface-variant">누적 소비량</div>
        </div>
      </div>

      {latestFeedback && (
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="ui-card-title text-on-surface inline-flex items-center gap-1.5">
              <MessageSquareText className="w-4 h-4 text-primary shrink-0" />
              <span>최근 러닝 코치 피드백</span>
            </span>
            <span className="ui-caption text-on-surface-variant">최신 기록 기준</span>
          </div>
          <p className="ui-body text-xs text-on-surface-variant leading-relaxed whitespace-pre-line break-keep">
            {latestFeedback}
          </p>
        </div>
      )}

      <RunningFeed
        logs={logs}
        isLoading={isLoading}
        expandedFeedbackId={expandedFeedbackId}
        onToggleFeedback={(id) =>
          setExpandedFeedbackId((prev) => (prev === id ? null : id))
        }
        onDeleteLog={handleDeleteLog}
        onOpenAddModal={() => setIsAddModalOpen(true)}
      />

      <RunningAddModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onCreated={fetchLogs}
      />

      <RunningSyncModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
      />
    </div>
  );
}
