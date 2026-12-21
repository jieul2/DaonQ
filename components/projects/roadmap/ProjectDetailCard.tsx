"use client";

import React from "react";
import { Calendar as CalendarIcon } from "lucide-react";
import { BacklogItem, ProjectRoadmap } from "@/lib/roadmapTypes";

interface ProjectDetailCardProps {
  activeProject: BacklogItem;
  roadmap: ProjectRoadmap;
}

export function ProjectDetailCard({ activeProject, roadmap }: ProjectDetailCardProps) {
  return (
    <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 sm:p-5 space-y-3 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-outline-variant/60 pb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="ui-card-title text-base sm:text-lg">{activeProject.title}</span>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
            {activeProject.status === "completed"
              ? "완료 보관됨"
              : activeProject.status === "promoted"
              ? "프로젝트 전환 완료"
              : "진행 확정"}
          </span>
          {activeProject.priority && (
            <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-surface-container text-on-surface-variant uppercase">
              우선순위: {activeProject.priority}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 text-xs text-on-surface-variant font-mono">
          <span className="flex items-center gap-1">
            <CalendarIcon size={13} className="text-primary" />
            <span>
              기간: {activeProject.startDate || roadmap.startDate} ~{" "}
              {activeProject.endDate || roadmap.endDate}
            </span>
          </span>
        </div>
      </div>

      <div className="space-y-1">
        <div className="text-xs font-semibold text-on-surface-variant">상세 설명 및 부가 메모</div>
        {activeProject.description ? (
          <p className="text-xs sm:text-sm text-on-surface leading-relaxed whitespace-pre-wrap bg-surface-container-low p-3.5 rounded-lg border border-outline-variant/60">
            {activeProject.description}
          </p>
        ) : (
          <p className="text-xs text-on-surface-variant/70 italic">
            등록된 추가 상세 설명이 없습니다.
          </p>
        )}
      </div>

      {activeProject.tags && activeProject.tags.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap pt-1">
          <span className="text-xs text-on-surface-variant font-medium mr-1">태그:</span>
          {activeProject.tags.map((tag, idx) => (
            <span
              key={idx}
              className="px-2 py-0.5 rounded-md bg-surface-container text-on-surface-variant text-[11px] font-medium"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
