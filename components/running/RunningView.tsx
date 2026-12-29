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
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-outline-variant pb-3">
        <div className="min-w-0 flex-1 w-full">
          <h1 className="ui-page-title text-on-surface break-keep">러닝 기록</h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsSyncModalOpen(true)}
            className="ui-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-container-lowest border border-outline-variant hover:bg-surface-container-low text-on-surface cursor-pointer whitespace-nowrap transition-colors"
          >
            <Activity className="w-3.5 h-3.5 text-on-surface-variant shrink-0" />
            <span>연동 안내</span>
          </button>
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="ui-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>기록 추가</span>
          </button>
        </div>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant rounded-lg grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-outline-variant overflow-hidden">
        <div className="p-4 space-y-1">
          <span className="ui-caption text-on-surface-variant">누적 거리</span>
          <div className="text-xl font-bold text-on-surface tabular-nums">
            {stats.totalDistanceKm}{" "}
            <span className="text-xs font-normal text-on-surface-variant">km</span>
          </div>
          <div className="text-[11px] text-on-surface-variant tabular-nums">총 {stats.totalRuns}회</div>
        </div>

        <div className="p-4 space-y-1 border-l border-outline-variant lg:border-l-0">
          <span className="ui-caption text-on-surface-variant">평균 페이스</span>
          <div className="text-xl font-bold text-on-surface tabular-nums">
            {stats.avgPace}{" "}
            <span className="text-xs font-normal text-on-surface-variant">/km</span>
          </div>
          <div className="text-[11px] text-on-surface-variant">전체 평균</div>
        </div>

        <div className="p-4 space-y-1">
          <span className="ui-caption text-on-surface-variant">총 시간</span>
          <div className="text-xl font-bold text-on-surface tabular-nums">
            {stats.totalDurationMinutes}{" "}
            <span className="text-xs font-normal text-on-surface-variant">분</span>
          </div>
          <div className="text-[11px] text-on-surface-variant tabular-nums">
            약 {(stats.totalDurationMinutes / 60).toFixed(1)}시간
          </div>
        </div>

        <div className="p-4 space-y-1 border-l border-outline-variant lg:border-l-0">
          <span className="ui-caption text-on-surface-variant">소모 칼로리</span>
          <div className="text-xl font-bold text-on-surface tabular-nums">
            {stats.totalCalories.toLocaleString()}{" "}
            <span className="text-xs font-normal text-on-surface-variant">kcal</span>
          </div>
          <div className="text-[11px] text-on-surface-variant">누적</div>
        </div>
      </div>

      {latestFeedback && (
        <div className="pl-4 border-l-2 border-primary/50 space-y-1 max-w-3xl">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-on-surface">
            <MessageSquareText className="w-3.5 h-3.5 text-primary shrink-0" />
            <span>최근 피드백</span>
          </div>
          <p className="text-xs text-on-surface-variant leading-relaxed whitespace-pre-line break-keep">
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
