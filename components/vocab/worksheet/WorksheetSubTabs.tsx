"use client";

import React from "react";
import { History, PenTool, Upload } from "lucide-react";

export type WorksheetSubTab = "solve" | "upload" | "history";

interface WorksheetSubTabsProps {
  subTab: WorksheetSubTab;
  historyCount: number;
  sheetCode?: string;
  onChangeSubTab: (tab: WorksheetSubTab) => void;
}

export function WorksheetSubTabs({
  subTab,
  historyCount,
  sheetCode,
  onChangeSubTab,
}: WorksheetSubTabsProps) {
  const tabs: Array<{ id: WorksheetSubTab; label: string; icon: React.ComponentType<{ size?: number }> }> = [
    { id: "solve", label: "빈칸 풀기", icon: PenTool },
    { id: "upload", label: "답안지 업로드 채점", icon: Upload },
    { id: "history", label: `시험지 이력 (${historyCount})`, icon: History },
  ];

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scrollbar-none flex-nowrap">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onChangeSubTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer shrink-0 whitespace-nowrap ${
                subTab === t.id
                  ? "bg-surface-container text-primary border border-primary/30"
                  : "text-on-surface-variant hover:bg-surface-container-low border border-outline-variant"
              }`}
            >
              <Icon size={13} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {sheetCode && subTab === "solve" && (
        <span className="ui-badge font-mono px-2.5 py-1 rounded bg-surface-container text-on-surface border border-outline-variant">
          코드: {sheetCode}
        </span>
      )}
    </div>
  );
}
