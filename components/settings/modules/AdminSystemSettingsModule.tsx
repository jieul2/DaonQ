"use client";

import React, { useState, useEffect, useCallback } from "react";
import { RefreshCw } from "lucide-react";
import { SwitchToggle } from "../common/SwitchToggle";
import { useSettings } from "../SettingsContext";
import { toast } from "@/lib/toast";

export interface AdminSettingsType {
  siteTitle: string;
  landingSubtitle: string;
  studyGoalQuestions: number;
  pomodoroDefaultMinutes: number;
  examDefaultTimeLimit: number;
  enableOnboardingGuide: boolean;
  enableNoticeBanner: boolean;
  noticeBannerText: string;
  noticeBannerType: "info" | "event" | "alert";
  logRetentionDays: number;
}

export function AdminSystemSettingsModule() {
  const { markSaved, setSaveStatus } = useSettings();

  const [adminSettings, setAdminSettings] = useState<AdminSettingsType>({
    siteTitle: "다온큐",
    landingSubtitle: "학습·일정·기록 작업 공간",
    studyGoalQuestions: 20,
    pomodoroDefaultMinutes: 25,
    examDefaultTimeLimit: 60,
    enableOnboardingGuide: true,
    enableNoticeBanner: false,
    noticeBannerText: "",
    noticeBannerType: "info",
    logRetentionDays: 90,
  });
  const [isLoadingAdminSettings, setIsLoadingAdminSettings] = useState(true);

  const loadAdminSettings = useCallback(async () => {
    setIsLoadingAdminSettings(true);
    try {
      const res = await fetch("/api/settings");
      if (res.ok) {
        const data = await res.json();
        setAdminSettings({
          siteTitle: data.siteTitle || "다온큐",
          landingSubtitle: data.landingSubtitle || "",
          studyGoalQuestions: Number(data.studyGoalQuestions) || 20,
          pomodoroDefaultMinutes: Number(data.pomodoroDefaultMinutes) || 25,
          examDefaultTimeLimit: Number(data.examDefaultTimeLimit) || 60,
          enableOnboardingGuide: data.enableOnboardingGuide !== false,
          enableNoticeBanner: !!data.enableNoticeBanner,
          noticeBannerText: data.noticeBannerText || "",
          noticeBannerType: data.noticeBannerType || "info",
          logRetentionDays: Number(data.logRetentionDays) || 90,
        });
      }
    } catch {
      toast.error("운영 설정을 불러오지 못했습니다.");
    } finally {
      setIsLoadingAdminSettings(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const res = await fetch("/api/settings");
        if (res.ok && !ignore) {
          const data = await res.json();
          setAdminSettings({
            siteTitle: data.siteTitle || "다온큐",
            landingSubtitle: data.landingSubtitle || "",
            studyGoalQuestions: Number(data.studyGoalQuestions) || 20,
            pomodoroDefaultMinutes: Number(data.pomodoroDefaultMinutes) || 25,
            examDefaultTimeLimit: Number(data.examDefaultTimeLimit) || 60,
            enableOnboardingGuide: data.enableOnboardingGuide !== false,
            enableNoticeBanner: !!data.enableNoticeBanner,
            noticeBannerText: data.noticeBannerText || "",
            noticeBannerType: data.noticeBannerType || "info",
            logRetentionDays: Number(data.logRetentionDays) || 90,
          });
        }
      } catch {
        if (!ignore) toast.error("운영 설정을 불러오지 못했습니다.");
      } finally {
        if (!ignore) setIsLoadingAdminSettings(false);
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, []);

  const saveAdminSettings = async (payload: Partial<AdminSettingsType>, successMessage: string) => {
    setSaveStatus("saving");
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setAdminSettings((prev) => ({ ...prev, ...payload }));
        markSaved();
        toast.success(successMessage);
      } else {
        setSaveStatus("error");
        toast.error("운영 설정을 저장하지 못했습니다.");
      }
    } catch {
      setSaveStatus("error");
      toast.error("서버와 통신하지 못했습니다.");
    }
  };

  return (
    <div className="w-full space-y-8">
      {/* 헤더 */}
      <div className="flex items-start justify-between gap-4 pb-3 border-b border-outline-variant">
        <div className="space-y-0.5">
          <h2 className="ui-section-title text-on-surface">운영 설정</h2>
          <p className="ui-caption text-on-surface-variant">
            사이트 제목, 학습 기본값, 공지 배너, 로그 보존 기간을 설정합니다.
          </p>
        </div>

        <button
          type="button"
          onClick={loadAdminSettings}
          disabled={isLoadingAdminSettings}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-container-lowest hover:bg-surface-container-low border border-outline-variant text-on-surface ui-caption font-medium transition-colors cursor-pointer shrink-0"
        >
          <RefreshCw size={12} className={isLoadingAdminSettings ? "animate-spin text-primary" : ""} />
          <span>새로고침</span>
        </button>
      </div>

      {/* 1. 사이트 기본 정보 */}
      <section className="space-y-4 pb-6 border-b border-outline-variant">
        <h3 className="ui-card-title text-on-surface">사이트 기본 정보</h3>

        <div className="space-y-3">
          <div>
            <label htmlFor="admin-site-title" className="ui-caption font-medium text-on-surface block mb-1">
              사이트 제목
            </label>
            <input
              id="admin-site-title"
              type="text"
              value={adminSettings.siteTitle}
              onChange={(e) => setAdminSettings((prev) => ({ ...prev, siteTitle: e.target.value }))}
              className="w-full bg-surface-container-lowest px-3 py-2 rounded-md border border-outline-variant ui-body text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            />
          </div>

          <div>
            <label htmlFor="admin-site-subtitle" className="ui-caption font-medium text-on-surface block mb-1">
              보조 설명 문구
            </label>
            <input
              id="admin-site-subtitle"
              type="text"
              value={adminSettings.landingSubtitle}
              onChange={(e) => setAdminSettings((prev) => ({ ...prev, landingSubtitle: e.target.value }))}
              placeholder="예: 학습·일정·기록 작업 공간"
              className="w-full bg-surface-container-lowest px-3 py-2 rounded-md border border-outline-variant ui-body text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            />
          </div>

          <button
            type="button"
            onClick={() =>
              saveAdminSettings(
                {
                  siteTitle: adminSettings.siteTitle,
                  landingSubtitle: adminSettings.landingSubtitle,
                },
                "기본 정보를 저장했습니다."
              )
            }
            className="px-4 py-2 rounded-md bg-primary text-on-primary ui-button hover:opacity-90 transition-opacity cursor-pointer"
          >
            기본 정보 저장
          </button>
        </div>
      </section>

      {/* 2. 학습 기본값 */}
      <section className="space-y-4 pb-6 border-b border-outline-variant">
        <h3 className="ui-card-title text-on-surface">학습 기본값</h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-2">
            <span className="ui-caption font-medium text-on-surface block">일일 목표 문항 수</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {[10, 20, 30, 50].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setAdminSettings((prev) => ({ ...prev, studyGoalQuestions: num }))}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors tabular-nums border ${
                    adminSettings.studyGoalQuestions === num
                      ? "bg-primary text-on-primary border-primary"
                      : "bg-surface-container-lowest border-outline-variant text-on-surface hover:bg-surface-container-low"
                  }`}
                >
                  {num}문제
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="ui-caption font-medium text-on-surface block">모의고사 기본 제한시간</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {[30, 60, 90, 120].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setAdminSettings((prev) => ({ ...prev, examDefaultTimeLimit: mins }))}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors tabular-nums border ${
                    adminSettings.examDefaultTimeLimit === mins
                      ? "bg-primary text-on-primary border-primary"
                      : "bg-surface-container-lowest border-outline-variant text-on-surface hover:bg-surface-container-low"
                  }`}
                >
                  {mins}분
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 py-2">
          <div>
            <p className="text-sm font-medium text-on-surface">첫 방문 안내 표시</p>
            <p className="ui-caption text-on-surface-variant">
              처음 가입한 사용자에게 주요 메뉴 안내를 표시합니다.
            </p>
          </div>
          <SwitchToggle
            ariaLabel="첫 방문 안내 표시"
            checked={adminSettings.enableOnboardingGuide}
            onChange={(val) => setAdminSettings((prev) => ({ ...prev, enableOnboardingGuide: val }))}
          />
        </div>

        <button
          type="button"
          onClick={() =>
            saveAdminSettings(
              {
                studyGoalQuestions: adminSettings.studyGoalQuestions,
                pomodoroDefaultMinutes: adminSettings.pomodoroDefaultMinutes,
                examDefaultTimeLimit: adminSettings.examDefaultTimeLimit,
                enableOnboardingGuide: adminSettings.enableOnboardingGuide,
              },
              "학습 기본값을 저장했습니다."
            )
          }
          className="px-4 py-2 rounded-md bg-primary text-on-primary ui-button hover:opacity-90 transition-opacity cursor-pointer"
        >
          학습 기본값 저장
        </button>
      </section>

      {/* 3. 상단 공지 배너 */}
      <section className="space-y-4 pb-6 border-b border-outline-variant">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="ui-card-title text-on-surface">상단 공지 배너</h3>
            <p className="ui-caption text-on-surface-variant mt-0.5">
              모든 페이지 상단에 공지 문구를 표시합니다.
            </p>
          </div>
          <SwitchToggle
            ariaLabel="상단 공지 배너 사용"
            checked={adminSettings.enableNoticeBanner}
            onChange={(val) => setAdminSettings((prev) => ({ ...prev, enableNoticeBanner: val }))}
          />
        </div>

        {adminSettings.enableNoticeBanner && (
          <div className="space-y-3">
            <div>
              <label htmlFor="admin-notice-text" className="ui-caption font-medium text-on-surface block mb-1">
                배너 문구
              </label>
              <input
                id="admin-notice-text"
                type="text"
                value={adminSettings.noticeBannerText}
                onChange={(e) => setAdminSettings((prev) => ({ ...prev, noticeBannerText: e.target.value }))}
                placeholder="표시할 공지 내용을 입력하세요"
                className="w-full bg-surface-container-lowest px-3 py-2 rounded-md border border-outline-variant ui-body text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              />
            </div>

            <div className="space-y-1.5">
              <span className="ui-caption font-medium text-on-surface block">배너 유형</span>
              <div className="flex items-center gap-1.5">
                {[
                  { id: "info", label: "안내" },
                  { id: "event", label: "일정" },
                  { id: "alert", label: "긴급" },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() =>
                      setAdminSettings((prev) => ({
                        ...prev,
                        noticeBannerType: t.id as "info" | "event" | "alert",
                      }))
                    }
                    className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors border ${
                      adminSettings.noticeBannerType === t.id
                        ? "bg-primary text-on-primary border-primary"
                        : "bg-surface-container-lowest border-outline-variant text-on-surface hover:bg-surface-container-low"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() =>
            saveAdminSettings(
              {
                enableNoticeBanner: adminSettings.enableNoticeBanner,
                noticeBannerText: adminSettings.noticeBannerText,
                noticeBannerType: adminSettings.noticeBannerType,
              },
              "공지 배너 설정을 저장했습니다."
            )
          }
          className="px-4 py-2 rounded-md bg-primary text-on-primary ui-button hover:opacity-90 transition-opacity cursor-pointer"
        >
          공지 배너 저장
        </button>
      </section>

      {/* 4. 감사 로그 보존 기간 */}
      <section className="space-y-4">
        <div className="space-y-0.5">
          <h3 className="ui-card-title text-on-surface">감사 로그 보존 기간</h3>
          <p className="ui-caption text-on-surface-variant">
            설정 기간이 지난 기록은 보관 정책에 따라 정리됩니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[30, 90, 180, 365].map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => setAdminSettings((prev) => ({ ...prev, logRetentionDays: days }))}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors tabular-nums border ${
                adminSettings.logRetentionDays === days
                  ? "bg-primary text-on-primary border-primary"
                  : "bg-surface-container-lowest border-outline-variant text-on-surface hover:bg-surface-container-low"
              }`}
            >
              {days}일
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() =>
            saveAdminSettings(
              { logRetentionDays: adminSettings.logRetentionDays },
              "보존 기간을 저장했습니다."
            )
          }
          className="px-4 py-2 rounded-md bg-primary text-on-primary ui-button hover:opacity-90 transition-opacity cursor-pointer"
        >
          보존 기간 저장
        </button>
      </section>
    </div>
  );
}
