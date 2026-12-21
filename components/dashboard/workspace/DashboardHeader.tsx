"use client";

import React from "react";
import Link from "next/link";
import { LayoutGrid, Check, ChevronUp, ChevronDown } from "lucide-react";
import type { WidgetItem } from "./types";

interface DashboardHeaderProps {
  currentDateStr: string;
  greeting: string;
  userName: string;
  mounted: boolean;
  todayEventCount: number;
  taskCount: number;
  completionRate: number;
  widgets: WidgetItem[];
  visibleWidgetCount: number;
  isWidgetMenuOpen: boolean;
  setIsWidgetMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
  widgetMenuRef: React.RefObject<HTMLDivElement | null>;
  onToggleWidget: (id: string) => void;
  onMoveWidgetInAll: (id: string, direction: "up" | "down") => void;
}

export function DashboardHeader({
  currentDateStr,
  greeting,
  userName,
  mounted,
  todayEventCount,
  taskCount,
  completionRate,
  widgets,
  visibleWidgetCount,
  isWidgetMenuOpen,
  setIsWidgetMenuOpen,
  widgetMenuRef,
  onToggleWidget,
  onMoveWidgetInAll,
}: DashboardHeaderProps) {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5 pb-2">
      {/* 좌측 인사말 */}
      <div className="min-w-0">
        <div className="ui-page-subtitle font-mono">{currentDateStr}</div>
        <h1 className="ui-page-title mt-1 break-keep min-w-0">
          {greeting}, <span className="text-primary">{userName}</span>님
        </h1>
      </div>

      {/* 우측 컨트롤 및 요약 바 */}
      <div className="flex items-center gap-2.5 shrink-0 flex-wrap sm:flex-nowrap">
        <div className="hidden sm:flex items-center gap-3 text-xs text-on-surface-variant px-3 py-2 rounded-lg bg-surface-container-low border border-outline-variant font-medium">
          <Link href="/calendar" className="hover:text-primary transition-colors">
            오늘 일정{" "}
            <span className="font-bold text-on-surface font-mono">
              {mounted ? todayEventCount : 0}
            </span>
          </Link>
          <span className="text-outline">·</span>
          <Link href="/tasks" className="hover:text-primary transition-colors">
            할일{" "}
            <span className="font-bold text-on-surface font-mono">
              {mounted ? taskCount : 0}
            </span>
          </Link>
          <span className="text-outline">·</span>
          <span>
            완료{" "}
            <span className="font-bold text-on-surface font-mono">
              {mounted ? `${completionRate}%` : "0%"}
            </span>
          </span>
        </div>

        {/* 위젯 구성 버튼 */}
        <div className="relative shrink-0" ref={widgetMenuRef}>
          <button
            type="button"
            onClick={() => setIsWidgetMenuOpen(!isWidgetMenuOpen)}
            className="flex items-center gap-1.5 px-3 py-2 bg-surface-container-low hover:bg-surface-container text-on-surface border border-outline-variant rounded-lg text-xs font-medium transition-colors cursor-pointer"
          >
            <LayoutGrid size={14} />
            <span>위젯 구성</span>
          </button>

          {isWidgetMenuOpen && (
            <div className="absolute right-0 top-full mt-2 w-64 sm:w-72 max-w-[calc(100vw-2rem)] bg-surface-container-lowest border border-outline-variant rounded-xl p-2 shadow-md z-50 space-y-1 text-on-surface animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between px-2.5 py-1.5 text-xs font-bold text-on-surface-variant border-b border-outline-variant mb-1">
                <span>홈 위젯 구성 및 순서</span>
                <span className="text-[10px] font-normal text-on-surface-variant/70">
                  {visibleWidgetCount}/{widgets.length} 표시중
                </span>
              </div>
              <div className="max-h-[380px] overflow-y-auto space-y-1 scrollbar-thin pr-0.5">
                {widgets.map((w, idx) => (
                  <div
                    key={w.id}
                    className="flex items-center justify-between px-2 py-1 rounded-lg hover:bg-surface-container-low transition-colors group/item"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleWidget(w.id)}
                      className="flex items-center gap-2 flex-1 text-left min-w-0 cursor-pointer py-1"
                    >
                      <div
                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                          w.visible
                            ? "bg-primary border-primary text-on-primary"
                            : "border-outline-variant bg-surface-container"
                        }`}
                      >
                        {w.visible && <Check size={11} />}
                      </div>
                      <span
                        className={`text-xs truncate ${
                          w.visible
                            ? "text-on-surface font-semibold"
                            : "text-on-surface-variant/60 font-light"
                        }`}
                      >
                        {w.title}
                      </span>
                    </button>

                    <div className="flex items-center gap-0.5 shrink-0 ml-1">
                      <button
                        type="button"
                        onClick={() => onMoveWidgetInAll(w.id, "up")}
                        disabled={idx === 0}
                        className="p-1 rounded text-on-surface-variant hover:text-primary hover:bg-surface-container disabled:opacity-20 cursor-pointer disabled:cursor-not-allowed transition-colors"
                        title="위로 이동"
                      >
                        <ChevronUp size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveWidgetInAll(w.id, "down")}
                        disabled={idx === widgets.length - 1}
                        className="p-1 rounded text-on-surface-variant hover:text-primary hover:bg-surface-container disabled:opacity-20 cursor-pointer disabled:cursor-not-allowed transition-colors"
                        title="아래로 이동"
                      >
                        <ChevronDown size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
