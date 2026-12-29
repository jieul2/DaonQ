"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  Users,
  Terminal,
  SlidersHorizontal,
  MessageSquareText,
  Database,
  ArrowRight,
  Tag,
  HardDrive,
  BookA,
} from "lucide-react";
import { GoogleMarkIcon } from "./common/GoogleMarkIcon";
import { SaveStatusIndicator } from "@/components/common/SaveStatusIndicator";
import { useSettings } from "./SettingsContext";

interface SettingsLayoutProps {
  activeModule: string;
  children: React.ReactNode;
}

export function SettingsLayout({ activeModule, children }: SettingsLayoutProps) {
  const { data: session } = useSession();
  const { saveStatus, savedTimeStr } = useSettings();

  const isAdmin = session?.user?.role === "admin";

  // 관리자 대기 중인 피드백, AI 채점 요청 및 기출 접근 요청 카운트
  const [pendingFeedbackCount, setPendingFeedbackCount] = useState(0);
  const [pendingVocabOcrCount, setPendingVocabOcrCount] = useState(0);
  const [pendingQuestionAccessCount, setPendingQuestionAccessCount] = useState(0);

  useEffect(() => {
    let ignore = false;
    async function loadPendingCount() {
      if (!isAdmin) return;
      try {
        const [fbRes, ocrRes, qaRes] = await Promise.all([
          fetch("/api/feedback?limit=1", { cache: "no-store" }),
          fetch("/api/vocab/ocr-requests?mode=admin&countOnly=true", { cache: "no-store" }),
          fetch("/api/questions/access?mode=admin&countOnly=true", { cache: "no-store" }),
        ]);
        if (fbRes.ok && !ignore) {
          const data = await fbRes.json();
          if (typeof data.pendingCount === "number") {
            setPendingFeedbackCount(data.pendingCount);
          }
        }
        if (ocrRes.ok && !ignore) {
          const data = await ocrRes.json();
          if (typeof data.pendingCount === "number") {
            setPendingVocabOcrCount(data.pendingCount);
          }
        }
        if (qaRes.ok && !ignore) {
          const data = await qaRes.json();
          if (typeof data.pendingCount === "number") {
            setPendingQuestionAccessCount(data.pendingCount);
          }
        }
      } catch {}
    }
    loadPendingCount();
    const handleNotifUpdate = () => {
      loadPendingCount();
    };
    window.addEventListener("daonq:notifications-updated", handleNotifUpdate);
    window.addEventListener("daonq:feedback-count-updated", handleNotifUpdate);
    window.addEventListener("daonq:vocab-ocr-updated", handleNotifUpdate);
    window.addEventListener("daonq:question-access-updated", handleNotifUpdate);
    return () => {
      ignore = true;
      window.removeEventListener("daonq:notifications-updated", handleNotifUpdate);
      window.removeEventListener("daonq:feedback-count-updated", handleNotifUpdate);
      window.removeEventListener("daonq:vocab-ocr-updated", handleNotifUpdate);
      window.removeEventListener("daonq:question-access-updated", handleNotifUpdate);
    };
  }, [isAdmin]);

  // 1. 일반 서비스 탭 목록
  const navTabs = [
    { id: "overview", label: "개요", href: "/settings/overview", hasGoogle: false },
    { id: "changelog", label: "업데이트 노트", href: "/settings/changelog", hasGoogle: false },
    { id: "calendar", label: "캘린더", href: "/settings/calendar", hasGoogle: true },
    { id: "notes", label: "노트", href: "/settings/notes", hasGoogle: false },
    { id: "tasks", label: "할일", href: "/settings/tasks", hasGoogle: false },
    { id: "drive", label: "드라이브", href: "/settings/drive", hasGoogle: true },
    { id: "bookmarks", label: "북마크", href: "/settings/bookmarks", hasGoogle: false },
    { id: "contacts", label: "연락처", href: "/settings/contacts", hasGoogle: true },
  ];

  // 2. 워크스페이스 탭 목록
  const subNavTabs = [
    { id: "mindmap", label: "마인드맵", href: "/settings/mindmap" },
    { id: "projects", label: "프로젝트", href: "/settings/projects" },
    { id: "chat", label: "채팅", href: "/settings/chat" },
  ];

  // 3. 관리자 전용 탭 목록
  const adminTabs = [
    { id: "categories", label: "카테고리관리", href: "/settings/categories", icon: Tag },
    { id: "questions", label: "문항관리", href: "/settings/questions", icon: Database },
    { id: "vocab", label: "단어관리", href: "/settings/vocab", icon: BookA },
    { id: "database", label: "DB관리", href: "/settings/database", icon: HardDrive },
    { id: "accounts", label: "계정관리", href: "/settings/accounts", icon: Users },
    { id: "logs", label: "감사로그", href: "/settings/logs", icon: Terminal },
    { id: "system", label: "운영설정", href: "/settings/system", icon: SlidersHorizontal },
    { id: "feedback", label: "피드백접수함", href: "/settings/feedback", icon: MessageSquareText },
  ];

  // 모듈 키 정규화
  const currentKey = activeModule === "admin-settings" ? "system" :
    activeModule === "admin-categories" ? "categories" :
    activeModule === "admin-accounts" ? "accounts" :
    activeModule === "admin-logs" ? "logs" :
    activeModule === "admin-feedback" ? "feedback" :
    activeModule === "admin-questions" ? "questions" :
    activeModule === "admin-vocab" ? "vocab" :
    activeModule === "admin-database" ? "database" :
    activeModule;

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-outline-variant">
        <div className="min-w-0 flex-1 w-full">
          <h1 className="ui-page-title text-on-surface break-keep">설정</h1>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-start md:self-auto">
          {/* 저장 상태 인디케이터 (실시간 동기화) */}
          <SaveStatusIndicator status={saveStatus} savedAt={savedTimeStr} />
        </div>
      </div>

      {/* 모바일 전용 상단 수평 스크롤 탭 바 */}
      <div className="flex md:hidden items-center gap-1.5 overflow-x-auto no-scrollbar scrollbar-none pb-1">
        {navTabs.map((tab) => (
          <Link
            key={tab.id}
            href={tab.href}
            className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors flex items-center gap-1 ${
              currentKey === tab.id
                ? "bg-primary text-on-primary font-semibold"
                : "bg-surface-container-low text-on-surface-variant hover:text-on-surface border border-outline-variant"
            }`}
          >
            <span>{tab.label}</span>
            {tab.hasGoogle && <GoogleMarkIcon />}
          </Link>
        ))}
        {subNavTabs.map((tab) => (
          <Link
            key={tab.id}
            href={tab.href}
            className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              currentKey === tab.id
                ? "bg-primary text-on-primary font-semibold"
                : "bg-surface-container-low text-on-surface-variant hover:text-on-surface border border-outline-variant"
            }`}
          >
            <span>{tab.label}</span>
          </Link>
        ))}
        {isAdmin && adminTabs.map((tab) => (
          <Link
            key={tab.id}
            href={tab.href}
            className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors flex items-center gap-1 ${
              currentKey === tab.id
                ? "bg-primary text-on-primary font-semibold"
                : "bg-surface-container-low text-on-surface-variant hover:text-on-surface border border-outline-variant"
            }`}
          >
            <tab.icon size={12} />
            <span>{tab.label}</span>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        <div className="hidden md:block md:col-span-3 space-y-0.5 pr-3 border-r border-outline-variant/70 select-none">
          {/* 1. 일반 서비스 탭 */}
          {navTabs.map((tab) => {
            const isActive = currentKey === tab.id;
            return (
              <Link
                key={tab.id}
                href={tab.href}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-md ui-body transition-colors cursor-pointer ${
                  isActive
                    ? "bg-surface-container-low text-on-surface font-semibold"
                    : "text-on-surface-variant font-normal hover:bg-surface-container-low/70 hover:text-on-surface"
                }`}
              >
                <span>{tab.label}</span>
                {tab.hasGoogle && <GoogleMarkIcon />}
              </Link>
            );
          })}

          <div className="h-px bg-outline-variant my-1.5 mx-1" />

          {/* 2. 워크스페이스 탭 */}
          {subNavTabs.map((tab) => {
            const isActive = currentKey === tab.id;
            return (
              <Link
                key={tab.id}
                href={tab.href}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-md ui-body transition-colors cursor-pointer ${
                  isActive
                    ? "bg-surface-container-low text-on-surface font-semibold"
                    : "text-on-surface-variant font-normal hover:bg-surface-container-low/70 hover:text-on-surface"
                }`}
              >
                <span>{tab.label}</span>
              </Link>
            );
          })}

          {/* 관리자 전용 섹션 */}
          {isAdmin && (
            <>
              <div className="h-px bg-outline-variant my-2 mx-1" />
              <div className="px-3 py-1.5 text-on-surface-variant flex items-center justify-between">
                <span className="ui-caption font-semibold">관리자</span>
                <span className="ui-badge px-1.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                  ADMIN
                </span>
              </div>

              {adminTabs.map((tab) => {
                const isActive = currentKey === tab.id;
                const Icon = tab.icon;

                return (
                  <Link
                    key={tab.id}
                    href={tab.href}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-md ui-body transition-colors cursor-pointer group ${
                      isActive
                        ? "bg-surface-container-low text-on-surface font-semibold"
                        : "text-on-surface-variant font-normal hover:bg-surface-container-low/70 hover:text-on-surface"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Icon
                        size={14}
                        className={isActive ? "text-primary" : "text-on-surface-variant"}
                      />
                      <span>{tab.label}</span>
                    </div>

                    {tab.id === "questions" && pendingQuestionAccessCount > 0 ? (
                      <span className="px-1.5 py-0.5 rounded-full text-[11px] font-semibold bg-error text-on-error tabular-nums">
                        {pendingQuestionAccessCount}
                      </span>
                    ) : tab.id === "questions" ? (
                      <ArrowRight
                        size={13}
                        className="text-on-surface-variant group-hover:text-primary group-hover:translate-x-0.5 transition-transform"
                      />
                    ) : tab.id === "feedback" && pendingFeedbackCount > 0 ? (
                      <span className="px-1.5 py-0.5 rounded-full text-[11px] font-semibold bg-error text-white tabular-nums">
                        {pendingFeedbackCount}
                      </span>
                    ) : tab.id === "vocab" && pendingVocabOcrCount > 0 ? (
                      <span className="px-1.5 py-0.5 rounded-full text-[11px] font-semibold bg-error text-white tabular-nums">
                        {pendingVocabOcrCount}
                      </span>
                    ) : (
                      isActive && <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                    )}
                  </Link>
                );
              })}
            </>
          )}
        </div>

        <div className="md:col-span-9 space-y-3.5">{children}</div>
      </div>
    </div>
  );
}
