"use client";

import React, { useEffect, useMemo, useState } from "react";
import { X, Trash2, Search } from "lucide-react";
import { BacklogItem } from "@/lib/roadmapTypes";
import { BAR_COLOR_OPTIONS } from "../types";

interface RoadmapItemModalProps {
  editingItemId: string | null;
  itemInputTab: "direct" | "backlog";
  onTabChange: (tab: "direct" | "backlog") => void;
  backlogList: BacklogItem[];
  backlogModalSearch: string;
  onBacklogSearchChange: (value: string) => void;
  itemTitle: string;
  itemStartDate: string;
  itemEndDate: string;
  itemAssignee: string;
  itemColor: string;
  onTitleChange: (value: string) => void;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
  onAssigneeChange: (value: string) => void;
  onColorChange: (value: string) => void;
  onSelectBacklog: (item: BacklogItem) => void;
  onDelete: (itemId: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

const STATUS_LABEL: Record<BacklogItem["status"], string> = {
  idea: "아이디어",
  review: "검토",
  approved: "확정",
  promoted: "프로젝트",
  completed: "완료",
};

export function RoadmapItemModal({
  editingItemId,
  itemInputTab,
  onTabChange,
  backlogList,
  backlogModalSearch,
  onBacklogSearchChange,
  itemTitle,
  itemStartDate,
  itemEndDate,
  itemAssignee,
  itemColor,
  onTitleChange,
  onStartDateChange,
  onEndDateChange,
  onAssigneeChange,
  onColorChange,
  onSelectBacklog,
  onDelete,
  onSubmit,
  onClose,
}: RoadmapItemModalProps) {
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const filteredModalBacklogs = useMemo(() => {
    const q = backlogModalSearch.toLowerCase().trim();
    if (!q) return backlogList;
    return backlogList.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q) ||
        b.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [backlogList, backlogModalSearch]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemTitle.trim()) {
      setError("항목 이름을 입력하세요.");
      return;
    }
    if (itemStartDate > itemEndDate) {
      setError("종료일은 시작일 이후여야 합니다.");
      return;
    }
    setError("");
    onSubmit(e);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-outline-variant bg-surface-container-lowest p-5 shadow-md space-y-4 text-on-surface"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-outline-variant pb-3">
          <h3 className="text-base font-semibold">
            {editingItemId ? "일정 항목 수정" : "일정 항목 추가"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {!editingItemId && (
          <div className="flex items-center gap-4 border-b border-outline-variant text-xs">
            <button
              type="button"
              onClick={() => onTabChange("direct")}
              className={`pb-2 border-b-2 -mb-px font-medium cursor-pointer transition-colors ${
                itemInputTab === "direct"
                  ? "border-primary text-primary"
                  : "border-transparent text-on-surface-variant hover:text-on-surface"
              }`}
            >
              직접 입력
            </button>
            <button
              type="button"
              onClick={() => onTabChange("backlog")}
              className={`pb-2 border-b-2 -mb-px font-medium cursor-pointer transition-colors ${
                itemInputTab === "backlog"
                  ? "border-primary text-primary"
                  : "border-transparent text-on-surface-variant hover:text-on-surface"
              }`}
            >
              백로그에서 가져오기
            </button>
          </div>
        )}

        {!editingItemId && itemInputTab === "backlog" && (
          <div className="space-y-2">
            <div className="relative">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
              />
              <input
                type="text"
                value={backlogModalSearch}
                onChange={(e) => onBacklogSearchChange(e.target.value)}
                placeholder="제목·설명 검색"
                className="w-full pl-8 pr-7 py-1.5 rounded-md border border-outline-variant bg-surface-container-low text-xs text-on-surface focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
              />
              {backlogModalSearch && (
                <button
                  type="button"
                  onClick={() => onBacklogSearchChange("")}
                  aria-label="검색어 지우기"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface cursor-pointer"
                >
                  <X size={12} />
                </button>
              )}
            </div>

            <div className="max-h-44 overflow-y-auto rounded-md border border-outline-variant divide-y divide-outline-variant">
              {filteredModalBacklogs.length === 0 ? (
                <p className="text-xs text-center py-6 text-on-surface-variant">
                  가져올 수 있는 백로그 항목이 없습니다.
                </p>
              ) : (
                filteredModalBacklogs.map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => onSelectBacklog(bg)}
                    className="w-full text-left px-3 py-2 hover:bg-surface-container-low transition-colors cursor-pointer space-y-0.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-on-surface truncate">
                        {bg.title}
                      </span>
                      <span className="text-[11px] px-1.5 py-0.5 rounded bg-surface-container text-on-surface-variant shrink-0">
                        {STATUS_LABEL[bg.status] || bg.status}
                      </span>
                    </div>
                    {bg.description && (
                      <p className="text-[11px] text-on-surface-variant truncate">
                        {bg.description}
                      </p>
                    )}
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
          <div>
            <label htmlFor="item-title" className="block text-xs font-medium text-on-surface-variant mb-1">
              항목 이름
            </label>
            <input
              id="item-title"
              type="text"
              value={itemTitle}
              onChange={(e) => onTitleChange(e.target.value)}
              placeholder="예: 화면 설계, API 개발, 검수"
              autoFocus
              className="w-full px-3 py-2 rounded-md border border-outline-variant bg-surface-container-low text-sm text-on-surface focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="item-start" className="block text-xs font-medium text-on-surface-variant mb-1">
                시작일
              </label>
              <input
                id="item-start"
                type="date"
                value={itemStartDate}
                onChange={(e) => onStartDateChange(e.target.value)}
                className="w-full px-2.5 py-2 rounded-md border border-outline-variant bg-surface-container-low text-sm tabular-nums focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
                required
              />
            </div>
            <div>
              <label htmlFor="item-end" className="block text-xs font-medium text-on-surface-variant mb-1">
                종료일
              </label>
              <input
                id="item-end"
                type="date"
                value={itemEndDate}
                onChange={(e) => onEndDateChange(e.target.value)}
                className="w-full px-2.5 py-2 rounded-md border border-outline-variant bg-surface-container-low text-sm tabular-nums focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="item-assignee" className="block text-xs font-medium text-on-surface-variant mb-1">
              담당자 (선택)
            </label>
            <input
              id="item-assignee"
              type="text"
              value={itemAssignee}
              onChange={(e) => onAssigneeChange(e.target.value)}
              placeholder="예: 박다훈"
              className="w-full px-3 py-2 rounded-md border border-outline-variant bg-surface-container-low text-sm text-on-surface focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-on-surface-variant mb-1.5">색상</span>
            <div className="flex items-center gap-2">
              {BAR_COLOR_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onColorChange(opt.color)}
                  aria-label={opt.label}
                  style={{ backgroundColor: opt.color }}
                  className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                    itemColor === opt.color
                      ? "ring-2 ring-offset-2 ring-offset-surface-container-lowest ring-primary scale-105"
                      : "opacity-75 hover:opacity-100"
                  }`}
                />
              ))}
            </div>
          </div>

          {error && <p className="text-xs text-error">{error}</p>}

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-outline-variant">
            {editingItemId ? (
              <button
                type="button"
                onClick={() => {
                  onDelete(editingItemId);
                  onClose();
                }}
                className="ui-button inline-flex items-center gap-1 px-2.5 py-2 rounded-md text-error hover:bg-error/10 cursor-pointer"
              >
                <Trash2 size={14} />
                <span>삭제</span>
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="ui-button px-3.5 py-2 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface cursor-pointer"
              >
                취소
              </button>
              <button
                type="submit"
                className="ui-button px-4 py-2 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer"
              >
                저장
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
