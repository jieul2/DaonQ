"use client";

import React from "react";
import {
  Calendar as CalendarIcon,
  Plus,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  CheckCheck,
  CheckCircle2,
  Share2,
} from "lucide-react";
import { BacklogItem, ProjectRoadmap } from "@/lib/roadmapTypes";
import { SaveStatusIndicator, SaveStatus } from "@/components/common/SaveStatusIndicator";

interface RoadmapHeaderProps {
  roadmap: ProjectRoadmap;
  activeProject: BacklogItem | null;
  saveStatus: SaveStatus;
  savedTimeStr: string;
  onBackToList: () => void;
  onRestoreProject: (proj: BacklogItem) => void;
  onCompleteProject: (proj: BacklogItem) => void;
  onOpenDateModal: () => void;
  onOpenInviteModal: () => void;
  onOpenCreateItem: () => void;
}

export function RoadmapHeader({
  roadmap,
  activeProject,
  saveStatus,
  savedTimeStr,
  onBackToList,
  onRestoreProject,
  onCompleteProject,
  onOpenDateModal,
  onOpenInviteModal,
  onOpenCreateItem,
}: RoadmapHeaderProps) {
  return (
    <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-3 border-b border-outline-variant">
      {/* 좌측: 목록 복귀 & 프로젝트 제목 & 기간 */}
      <div className="flex items-center gap-3 min-w-0 flex-1 w-full">
        <button
          type="button"
          onClick={onBackToList}
          className="p-1.5 hover:bg-surface-container rounded-md text-on-surface-variant hover:text-on-surface transition-colors shrink-0 cursor-pointer"
          title="프로젝트 목록으로 돌아가기"
        >
          <ChevronLeft size={20} />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={onBackToList}
              className="text-sm text-primary hover:underline font-semibold flex items-center gap-1 cursor-pointer mr-1"
            >
              <span>프로젝트 목록</span>
              <ChevronRight size={13} />
            </button>
            <h1 className="ui-page-title truncate max-w-xl break-keep">
              {activeProject
                ? activeProject.title
                : roadmap.name === "1"
                ? "프로젝트 로드맵"
                : roadmap.name}
            </h1>
            {activeProject ? (
              activeProject.status === "completed" ? (
                <span className="px-2.5 py-0.5 rounded-full bg-secondary/15 text-secondary border border-secondary/30 text-xs font-semibold flex items-center gap-1">
                  <CheckCircle2 size={12} />
                  <span>완료 보관됨</span>
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-semibold">
                  {activeProject.status === "promoted" ? "프로젝트 전환 완료" : "진행 확정"}
                </span>
              )
            ) : (
              <span className="px-2.5 py-0.5 rounded-full bg-surface-container text-on-surface-variant text-xs font-semibold font-mono">
                프로젝트
              </span>
            )}
          </div>
          <p className="text-sm text-on-surface-variant font-normal mt-0.5 truncate">
            {activeProject?.description ? `${activeProject.description} · ` : ""}
            기간: {roadmap.startDate} ~ {roadmap.endDate}
          </p>
        </div>
      </div>

      {/* 우측 도구 버튼 */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar scrollbar-none flex-nowrap py-1 max-w-full w-full xl:w-auto xl:shrink-0 text-sm">
        <SaveStatusIndicator status={saveStatus} savedAt={savedTimeStr} />

        {activeProject &&
          (activeProject.status === "completed" ? (
            <button
              type="button"
              onClick={() => onRestoreProject(activeProject)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-surface-container hover:bg-surface-container-high text-on-surface border border-outline-variant rounded-md font-semibold transition-colors cursor-pointer"
              title="다시 진행 중인 프로젝트로 복원합니다"
            >
              <RotateCcw size={14} className="text-primary" />
              <span>다시 진행하기</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onCompleteProject(activeProject)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-primary/10 hover:bg-primary/20 text-primary border border-primary/30 rounded-md font-bold transition-colors cursor-pointer"
              title="이 프로젝트를 완료 처리하고 끝난 보관함으로 이동합니다"
            >
              <CheckCheck size={14} />
              <span>프로젝트 완료</span>
            </button>
          ))}

        <button
          type="button"
          onClick={onOpenDateModal}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-surface-container-low hover:bg-surface-container text-on-surface border border-outline-variant rounded-md font-semibold transition-colors cursor-pointer"
        >
          <CalendarIcon size={14} className="text-primary" />
          <span>기간 수정</span>
        </button>

        <button
          type="button"
          onClick={onOpenInviteModal}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 hover:bg-primary/20 text-primary border border-primary/30 rounded-md font-bold transition-colors cursor-pointer"
          title="회원 이메일을 입력하여 이 로드맵 협업 공유"
        >
          <Share2 size={14} />
          <span>공유 · 협업 ({roadmap.members.length + 1})</span>
        </button>

        <button
          type="button"
          onClick={onOpenCreateItem}
          className="flex items-center gap-1.5 px-3.5 py-1.5 bg-primary hover:opacity-90 text-on-primary font-bold rounded-md transition-all cursor-pointer shadow-xs"
        >
          <Plus size={15} />
          <span>항목 추가</span>
        </button>
      </div>
    </div>
  );
}
