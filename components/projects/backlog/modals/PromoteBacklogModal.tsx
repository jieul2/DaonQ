"use client";

import React from "react";
import { Calendar, FolderGit2, X } from "lucide-react";
import type { BacklogItem } from "@/lib/roadmapTypes";
import { PROMOTE_COLORS } from "../types";

interface PromoteBacklogModalProps {
  item: BacklogItem | null;
  startDate: string;
  setStartDate: (value: string) => void;
  endDate: string;
  setEndDate: (value: string) => void;
  color: string;
  setColor: (value: string) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function PromoteBacklogModal({
  item,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  color,
  setColor,
  onClose,
  onSubmit,
}: PromoteBacklogModalProps) {
  if (!item) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-5 sm:p-6 w-full max-w-md space-y-4 text-on-surface">
        <div className="flex justify-between items-center border-b border-outline-variant pb-3">
          <div className="flex items-center gap-2">
            <FolderGit2 size={16} className="text-primary" />
            <h3 className="font-semibold text-base text-on-surface">프로젝트 로드맵 등록</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-on-surface-variant hover:text-on-surface cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <p className="text-sm text-on-surface-variant font-light">
          선택한 백로그를 프로젝트 타임라인으로 등록하고 기간을 배정합니다.
        </p>

        <form onSubmit={onSubmit} className="space-y-3.5 text-sm">
          <div>
            <label className="block font-medium text-on-surface mb-1 text-sm">로드맵 항목명</label>
            <input
              type="text"
              defaultValue={item.title}
              className="w-full p-2 bg-surface-container-low border border-outline-variant rounded-md font-medium text-sm"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-on-surface mb-1 text-sm">시작일</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full p-2 bg-surface-container-low border border-outline-variant rounded-md text-sm font-mono"
                required
              />
            </div>
            <div>
              <label className="block font-medium text-on-surface mb-1 text-sm">종료일</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full p-2 bg-surface-container-low border border-outline-variant rounded-md text-sm font-mono"
                required
              />
            </div>
          </div>

          <div>
            <label className="block font-medium text-on-surface mb-1 text-sm">간트 바 색상</label>
            <div className="flex gap-2">
              {PROMOTE_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  style={{ backgroundColor: c }}
                  className={`w-6 h-6 rounded-md cursor-pointer transition-transform ${
                    color === c ? "scale-110 ring-2 ring-primary" : "opacity-70"
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="p-3 bg-surface-container-low border border-outline-variant rounded-md text-sm space-y-1">
            <p className="font-semibold text-on-surface text-xs">안내 사항</p>
            <p className="text-on-surface-variant font-light text-xs leading-relaxed">
              등록 후 프로젝트 페이지에서 주차별 타임라인 바 확인 및 초대된 팀원들과 댓글 피드백을
              작성할 수 있습니다.
            </p>
          </div>

          <div className="flex gap-2 pt-2 border-t border-outline-variant">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2 bg-surface-container-low hover:bg-surface-container rounded-md font-medium text-sm cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              className="flex-1 py-2 bg-primary text-on-primary font-semibold rounded-md text-sm cursor-pointer hover:opacity-90 flex items-center justify-center gap-1.5"
            >
              <Calendar size={14} />
              <span>로드맵 등록 완료</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
