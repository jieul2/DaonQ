"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { RefreshCw, ArrowRight, BookA, CheckCircle2 } from "lucide-react";
import { VocabLearningSection, type VocabStatItem } from "./VocabLearningSection";

interface HeatmapDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
  studyMinutes: number;
  questionsSolved: number;
  diaryWritten: boolean;
  vocabCount?: number;
}

interface LearningStats {
  currentStreak: number;
  longestStreak: number;
  totalStudyMinutes: number;
  totalStudyHours: number;
  totalQuestionsSolved: number;
  totalQuestionsCorrect: number;
  overallAccuracy: number;
  monthlyActiveDays: number;
  totalVocabMastered?: number;
  totalVocabTracked?: number;
  totalWorksheetsGraded?: number;
  vocabAccuracy?: number;
}

interface SubjectStat {
  subject: string;
  solved: number;
  correct: number;
  accuracy: number;
}

interface ActivityItem {
  type: string;
  title: string;
  timestamp: string;
}

const HEATMAP_LEVEL_CLASSES: Record<number, string> = {
  0: "bg-surface-container-low border border-outline-variant/60",
  1: "bg-primary/20 border border-primary/25",
  2: "bg-primary/45 border border-primary/45",
  3: "bg-primary/70 border border-primary/70",
  4: "bg-primary border border-primary",
};

export function LearningView() {
  const [heatmap, setHeatmap] = useState<HeatmapDay[]>([]);
  const [stats, setStats] = useState<LearningStats>({
    currentStreak: 0,
    longestStreak: 0,
    totalStudyMinutes: 0,
    totalStudyHours: 0,
    totalQuestionsSolved: 0,
    totalQuestionsCorrect: 0,
    overallAccuracy: 0,
    monthlyActiveDays: 0,
  });
  const [subjectStats, setSubjectStats] = useState<SubjectStat[]>([]);
  const [vocabStats, setVocabStats] = useState<VocabStatItem[]>([]);
  const [recentActivities, setRecentActivities] = useState<ActivityItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hoveredDay, setHoveredDay] = useState<HeatmapDay | null>(null);

  const fetchLearningData = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/learning-log");
      if (res.ok) {
        const data = await res.json();
        setHeatmap(data.heatmap || []);
        if (data.stats) setStats(data.stats);
        setSubjectStats(data.subjectStats || []);
        setVocabStats(data.vocabStats || []);
        setRecentActivities(data.recentActivities || []);
      }
    } catch (e) {
      console.error("Failed to fetch learning log data:", e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const res = await fetch("/api/learning-log");
        if (res.ok && !ignore) {
          const data = await res.json();
          setHeatmap(data.heatmap || []);
          if (data.stats) setStats(data.stats);
          setSubjectStats(data.subjectStats || []);
          setVocabStats(data.vocabStats || []);
          setRecentActivities(data.recentActivities || []);
        }
      } catch (e) {
        console.error(e);
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, []);

  const heatmapWeeks = useMemo(() => {
    const weeks: HeatmapDay[][] = [];
    let currentWeek: HeatmapDay[] = [];
    heatmap.forEach((day, idx) => {
      currentWeek.push(day);
      if (currentWeek.length === 7 || idx === heatmap.length - 1) {
        weeks.push(currentWeek);
        currentWeek = [];
      }
    });
    return weeks;
  }, [heatmap]);

  const activeDaysTotal = useMemo(
    () => heatmap.filter((d) => d.count > 0).length,
    [heatmap]
  );

  return (
    <div className="w-full space-y-5 text-on-surface pb-10">
      {/* 상단 플랫 헤더 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-outline-variant">
        <div className="min-w-0 flex-1 space-y-0.5">
          <h1 className="ui-page-title text-on-surface break-keep">학습 성장 리포트</h1>
          <p className="ui-page-subtitle text-on-surface-variant break-keep">
            최근 180일 학습 기록과 기출문제·암기장 통계를 한곳에서 확인합니다.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchLearningData}
          disabled={isLoading}
          className="ui-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface cursor-pointer self-start sm:self-auto shrink-0 transition-colors"
        >
          <RefreshCw size={13} className={isLoading ? "animate-spin text-primary" : "text-on-surface-variant"} />
          <span>새로고침</span>
        </button>
      </div>

      {/* 핵심 지표 요약 바 (단일 프레임 분할) */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-outline-variant overflow-hidden">
        <div className="p-4 space-y-1">
          <div className="ui-caption text-on-surface-variant">연속 학습</div>
          <div className="text-xl font-bold text-on-surface tabular-nums">
            {stats.currentStreak}
            <span className="text-xs font-medium text-on-surface-variant ml-1">일</span>
          </div>
          <div className="text-[11px] text-on-surface-variant">
            최장 {stats.longestStreak}일
          </div>
        </div>

        <div className="p-4 space-y-1 border-l border-outline-variant lg:border-l-0">
          <div className="ui-caption text-on-surface-variant">누적 공부 시간</div>
          <div className="text-xl font-bold text-on-surface tabular-nums">
            {stats.totalStudyHours}
            <span className="text-xs font-medium text-on-surface-variant ml-1">시간</span>
          </div>
          <div className="text-[11px] text-on-surface-variant">
            총 {stats.totalStudyMinutes}분 기록
          </div>
        </div>

        <div className="p-4 space-y-1">
          <div className="ui-caption text-on-surface-variant">기출문제 정답률</div>
          <div className="text-xl font-bold text-on-surface tabular-nums">
            {stats.overallAccuracy}
            <span className="text-xs font-medium text-on-surface-variant ml-0.5">%</span>
          </div>
          <div className="text-[11px] text-on-surface-variant tabular-nums">
            {stats.totalQuestionsCorrect} / {stats.totalQuestionsSolved}문항 정답
          </div>
        </div>

        <div className="p-4 space-y-1 border-l border-outline-variant lg:border-l-0">
          <div className="ui-caption text-on-surface-variant">이번 달 학습일</div>
          <div className="text-xl font-bold text-on-surface tabular-nums">
            {stats.monthlyActiveDays}
            <span className="text-xs font-medium text-on-surface-variant ml-1">일</span>
          </div>
          <div className="text-[11px] text-on-surface-variant tabular-nums">
            180일 중 {activeDaysTotal}일 활동
          </div>
        </div>
      </div>

      {/* 180일 학습 잔디 */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="ui-section-title text-on-surface">학습 잔디</h2>
          <span className="ui-caption text-on-surface-variant">최근 180일</span>
        </div>

        <div className="overflow-x-auto pb-1">
          <div className="inline-flex gap-1">
            {heatmapWeeks.map((week, wIdx) => (
              <div key={wIdx} className="flex flex-col gap-1">
                {week.map((day) => (
                  <button
                    key={day.date}
                    type="button"
                    onMouseEnter={() => setHoveredDay(day)}
                    onMouseLeave={() => setHoveredDay(null)}
                    onFocus={() => setHoveredDay(day)}
                    aria-label={`${day.date} 활동 ${day.count}점`}
                    className={`w-3.5 h-3.5 rounded-[3px] cursor-pointer focus:outline-none focus:ring-1 focus:ring-primary ${
                      HEATMAP_LEVEL_CLASSES[day.level] || HEATMAP_LEVEL_CLASSES[0]
                    }`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2.5 border-t border-outline-variant text-xs">
          <div className="min-h-[18px] ui-caption text-on-surface-variant">
            {hoveredDay ? (
              <span className="text-on-surface">
                <span className="font-mono font-semibold text-primary">{hoveredDay.date}</span>
                {" · "}
                {hoveredDay.count > 0
                  ? `기출 ${hoveredDay.questionsSolved}문항 · 암기장 ${hoveredDay.vocabCount || 0}건 · 집중 ${hoveredDay.studyMinutes}분${
                      hoveredDay.diaryWritten ? " · 일기 작성" : ""
                    }`
                  : "기록 없음"}
              </span>
            ) : (
              "칸에 마우스를 올리면 날짜별 학습 내역이 표시됩니다."
            )}
          </div>

          <div className="flex items-center gap-1 ui-caption text-on-surface-variant shrink-0">
            <span className="mr-0.5">적음</span>
            <span className={`w-2.5 h-2.5 rounded-[2px] ${HEATMAP_LEVEL_CLASSES[0]}`} />
            <span className={`w-2.5 h-2.5 rounded-[2px] ${HEATMAP_LEVEL_CLASSES[1]}`} />
            <span className={`w-2.5 h-2.5 rounded-[2px] ${HEATMAP_LEVEL_CLASSES[2]}`} />
            <span className={`w-2.5 h-2.5 rounded-[2px] ${HEATMAP_LEVEL_CLASSES[3]}`} />
            <span className={`w-2.5 h-2.5 rounded-[2px] ${HEATMAP_LEVEL_CLASSES[4]}`} />
            <span className="ml-0.5">많음</span>
          </div>
        </div>
      </section>

      {/* 과목별 정답률 & 최근 활동 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-outline-variant">
            <h2 className="ui-section-title text-on-surface">과목별 정답률</h2>
            <Link
              href="/exam/subject"
              className="ui-caption font-medium text-primary hover:underline inline-flex items-center gap-1"
            >
              <span>기출 풀기</span>
              <ArrowRight size={12} />
            </Link>
          </div>

          {subjectStats.length === 0 ? (
            <div className="px-5 py-10 text-center ui-caption text-on-surface-variant">
              아직 풀이한 기출문제 기록이 없습니다.
            </div>
          ) : (
            <div className="divide-y divide-outline-variant">
              {subjectStats.map((sub) => {
                const isWeak = sub.solved >= 3 && sub.accuracy < 60;
                return (
                  <div key={sub.subject} className="px-4 sm:px-5 py-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="ui-card-title text-on-surface truncate">
                          {sub.subject}
                        </span>
                        {isWeak && (
                          <span className="text-[11px] font-medium text-red-600 dark:text-red-400 shrink-0">
                            복습 필요
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 font-mono tabular-nums shrink-0">
                        <span className="font-semibold text-on-surface">{sub.accuracy}%</span>
                        <span className="text-[11px] text-on-surface-variant">
                          {sub.correct}/{sub.solved}
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-surface-container overflow-hidden">
                      <div
                        style={{ width: `${Math.min(100, Math.max(2, sub.accuracy))}%` }}
                        className={`h-full rounded-full ${
                          sub.accuracy >= 80
                            ? "bg-emerald-500"
                            : sub.accuracy >= 60
                            ? "bg-primary"
                            : "bg-red-500"
                        }`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-outline-variant">
            <h2 className="ui-section-title text-on-surface">최근 학습 활동</h2>
            <span className="ui-caption text-on-surface-variant">최신 {recentActivities.length}건</span>
          </div>

          {recentActivities.length === 0 ? (
            <div className="px-5 py-10 text-center ui-caption text-on-surface-variant">
              아직 기록된 학습 활동이 없습니다.
            </div>
          ) : (
            <ul className="divide-y divide-outline-variant max-h-[360px] overflow-y-auto">
              {recentActivities.map((act, idx) => (
                <li
                  key={idx}
                  className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {act.type === "vocab" ? (
                      <BookA size={13} className="text-on-surface-variant shrink-0" />
                    ) : (
                      <CheckCircle2 size={13} className="text-on-surface-variant shrink-0" />
                    )}
                    <span className="ui-body text-on-surface truncate">{act.title}</span>
                  </div>
                  <span className="text-[11px] text-on-surface-variant font-mono whitespace-nowrap shrink-0">
                    {new Date(act.timestamp).toLocaleDateString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* 암기장 학습 현황 */}
      <VocabLearningSection
        totalMastered={stats.totalVocabMastered || 0}
        totalWorksheetsGraded={stats.totalWorksheetsGraded || 0}
        vocabAccuracy={stats.vocabAccuracy || 0}
        vocabStats={vocabStats}
      />
    </div>
  );
}
