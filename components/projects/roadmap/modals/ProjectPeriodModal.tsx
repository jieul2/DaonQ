"use client";

import React from "react";
import { X } from "lucide-react";

interface ProjectPeriodModalProps {
  startDate: string;
  endDate: string;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export function ProjectPeriodModal({
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  onSubmit,
  onClose,
}: ProjectPeriodModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 w-full max-w-sm shadow-md space-y-4 text-on-surface">
        <div className="flex justify-between items-center border-b border-outline-variant pb-3">
          <h3 className="font-bold text-base text-on-surface">프로젝트 전체 기간 수정</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-on-surface-variant hover:text-on-surface cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-3.5 text-sm">
          <div>
            <label className="block font-bold text-on-surface mb-1 text-sm">시작일</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => onStartDateChange(e.target.value)}
              className="w-full p-2.5 bg-surface-container-low border border-outline-variant rounded-xl text-sm"
              required
            />
          </div>

          <div>
            <label className="block font-bold text-on-surface mb-1 text-sm">종료일</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => onEndDateChange(e.target.value)}
              className="w-full p-2.5 bg-surface-container-low border border-outline-variant rounded-xl text-sm"
              required
            />
          </div>

          <div className="flex gap-2 pt-2">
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
              저장하기
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
