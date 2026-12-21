"use client";

import React, { useMemo } from "react";
import { X, Trash2, ListTodo, Search } from "lucide-react";
import { BacklogItem } from "@/lib/roadmapTypes";
import { MODAL_BAR_COLORS } from "../types";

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
  itemColor: string;
  onTitleChange: (value: string) => void;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
  onColorChange: (value: string) => void;
  onSelectBacklog: (item: BacklogItem) => void;
  onDelete: (itemId: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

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
  itemColor,
  onTitleChange,
  onStartDateChange,
  onEndDateChange,
  onColorChange,
  onSelectBacklog,
  onDelete,
  onSubmit,
  onClose,
}: RoadmapItemModalProps) {
  const filteredModalBacklogs = useMemo(() => {
    if (!backlogModalSearch.trim()) return backlogList;
    const q = backlogModalSearch.toLowerCase().trim();
    return backlogList.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q) ||
        b.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [backlogList, backlogModalSearch]);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 w-full max-w-md shadow-md space-y-4 text-on-surface">
        <div className="flex justify-between items-center border-b border-outline-variant pb-3">
          <h3 className="font-bold text-base text-on-surface">
            {editingItemId ? "로드맵 항목 수정" : "새 로드맵 항목 추가"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-on-surface-variant hover:text-on-surface cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* 신규 등록 탭 전환: 직접 입력 vs 백로그에서 불러오기 */}
        {!editingItemId && (
          <div className="flex bg-surface-container-low p-1 rounded-xl border border-outline-variant text-sm">
            <button
              type="button"
              onClick={() => onTabChange("direct")}
              className={`flex-1 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                itemInputTab === "direct"
                  ? "bg-surface-container-lowest text-primary shadow-xs"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              직접 입력
            </button>
            <button
              type="button"
              onClick={() => onTabChange("backlog")}
              className={`flex-1 py-1.5 rounded-lg font-bold transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                itemInputTab === "backlog"
                  ? "bg-surface-container-lowest text-primary shadow-xs"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <ListTodo size={14} />
              <span>백로그에서 불러오기</span>
            </button>
          </div>
        )}

        {/* 백로그에서 불러오기 리스트 */}
        {!editingItemId && itemInputTab === "backlog" && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs text-on-surface-variant font-medium">
                로드맵으로 전환할 백로그를 선택하세요:
              </p>
              <span className="text-xs text-on-surface-variant font-mono">
                {filteredModalBacklogs.length}개
              </span>
            </div>

            <div className="relative">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
              />
              <input
                type="text"
                value={backlogModalSearch}
                onChange={(e) => onBacklogSearchChange(e.target.value)}
                placeholder="백로그 제목·설명 검색..."
                className="w-full pl-7 pr-7 py-1.5 bg-surface-container-low border border-outline-variant rounded-lg text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary transition-all font-normal"
              />
              {backlogModalSearch && (
                <button
                  type="button"
                  onClick={() => onBacklogSearchChange("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface p-0.5 cursor-pointer"
                  title="검색어 지우기"
                >
                  <X size={12} />
                </button>
              )}
            </div>

            <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
              {backlogList.length === 0 ? (
                <p className="text-sm text-center py-4 text-on-surface-variant">
                  등록된 백로그 항목이 없습니다.
                </p>
              ) : filteredModalBacklogs.length === 0 ? (
                <p className="text-sm text-center py-4 text-on-surface-variant">
                  &apos;{backlogModalSearch}&apos; 검색 결과가 없습니다.
                </p>
              ) : (
                filteredModalBacklogs.map((bg) => (
                  <div
                    key={bg.id}
                    onClick={() => onSelectBacklog(bg)}
                    className="p-2.5 rounded-xl bg-surface-container-low hover:bg-surface-container border border-outline-variant cursor-pointer text-sm space-y-1 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-on-surface">{bg.title}</span>
                      <span className="text-xs px-1.5 py-0.5 rounded bg-surface-container-high text-on-surface-variant font-mono">
                        {bg.status}
                      </span>
                    </div>
                    {bg.description && (
                      <p className="text-xs text-on-surface-variant line-clamp-1">
                        {bg.description}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-3.5 text-sm">
          <div>
            <label className="block font-bold text-on-surface mb-1 text-sm">항목명</label>
            <input
              type="text"
              value={itemTitle}
              onChange={(e) => onTitleChange(e.target.value)}
              placeholder="예: 제품 회의, 기능 테스트"
              className="w-full p-2.5 bg-surface-container-low border border-outline-variant rounded-xl font-medium text-sm"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-bold text-on-surface mb-1 text-sm">시작일</label>
              <input
                type="date"
                value={itemStartDate}
                onChange={(e) => onStartDateChange(e.target.value)}
                className="w-full p-2.5 bg-surface-container-low border border-outline-variant rounded-xl text-sm"
                required
              />
            </div>
            <div>
              <label className="block font-bold text-on-surface mb-1 text-sm">종료일</label>
              <input
                type="date"
                value={itemEndDate}
                onChange={(e) => onEndDateChange(e.target.value)}
                className="w-full p-2.5 bg-surface-container-low border border-outline-variant rounded-xl text-sm"
                required
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-on-surface mb-1 text-sm">간트 바 색상</label>
            <div className="flex gap-2">
              {MODAL_BAR_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => onColorChange(c)}
                  style={{ backgroundColor: c }}
                  className={`w-7 h-7 rounded-lg cursor-pointer transition-transform ${
                    itemColor === c ? "scale-110 ring-2 ring-white shadow-md" : "opacity-80"
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="flex gap-2 pt-2 border-t border-outline-variant">
            {editingItemId && (
              <button
                type="button"
                onClick={() => {
                  onDelete(editingItemId);
                  onClose();
                }}
                className="py-2.5 px-3 bg-destructive/10 text-destructive rounded-xl font-bold text-sm flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 size={14} /> 삭제
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 bg-surface-container-low hover:bg-surface-container rounded-xl font-bold text-sm cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 bg-primary text-on-primary font-bold rounded-xl shadow-xs text-sm cursor-pointer"
            >
              저장
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
