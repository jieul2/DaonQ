"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Calendar as CalendarIcon,
  X,
  FolderGit2,
  ArrowRight,
  Archive,
  RotateCcw,
  CheckCheck,
  CheckCircle2,
  Search,
} from "lucide-react";
import { BacklogItem } from "@/lib/roadmapTypes";
import { RoadmapContextTarget } from "./types";

interface ProjectListViewProps {
  confirmedProjects: BacklogItem[];
  completedProjects: BacklogItem[];
  activeProject: BacklogItem | null;
  sharedRoadmapIds: Set<string>;
  onSelectProject: (projectId: string) => void;
  onCompleteProject: (proj: BacklogItem) => void;
  onRestoreProject: (proj: BacklogItem) => void;
  onOpenContextMenu: (e: React.MouseEvent, target: RoadmapContextTarget) => void;
}

export function ProjectListView({
  confirmedProjects,
  completedProjects,
  activeProject,
  sharedRoadmapIds,
  onSelectProject,
  onCompleteProject,
  onRestoreProject,
  onOpenContextMenu,
}: ProjectListViewProps) {
  const [projectListTab, setProjectListTab] = useState<"active" | "completed">("active");
  const [projectSearchQuery, setProjectSearchQuery] = useState("");

  const filteredConfirmedProjects = useMemo(() => {
    if (!projectSearchQuery.trim()) return confirmedProjects;
    const q = projectSearchQuery.toLowerCase().trim();
    return confirmedProjects.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q) ||
        b.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [confirmedProjects, projectSearchQuery]);

  const filteredCompletedProjects = useMemo(() => {
    if (!projectSearchQuery.trim()) return completedProjects;
    const q = projectSearchQuery.toLowerCase().trim();
    return completedProjects.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q) ||
        b.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [completedProjects, projectSearchQuery]);

  return (
    <div className="w-full space-y-6 text-on-surface">
      {/* 헤더 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-outline-variant">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="ui-page-title">프로젝트</h1>
            <span className="ui-badge px-2.5 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-mono">
              {projectListTab === "active" ? confirmedProjects.length : completedProjects.length}개
            </span>
          </div>
          <p className="ui-page-subtitle mt-0.5">
            백로그(아이디어)에서 진행 확정된 프로젝트 목록입니다. 카드를 클릭하면 상세 로드맵
            마일스톤과 간트 타임라인을 확인할 수 있습니다.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/ideas"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-surface-container-low hover:bg-surface-container text-on-surface border border-outline-variant text-sm font-medium transition-colors"
          >
            <span>+ 아이디어에서 추가 확정</span>
            <ArrowRight size={13} />
          </Link>
        </div>
      </div>

      {/* 탭 스위처 & 프로젝트 실시간 검색창 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-outline-variant pb-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setProjectListTab("active")}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-t-lg text-sm font-semibold border-b-2 transition-all cursor-pointer ${
              projectListTab === "active"
                ? "border-primary text-primary bg-primary/[0.04]"
                : "border-transparent text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low"
            }`}
          >
            <FolderGit2 size={15} />
            <span>진행 중인 프로젝트</span>
            <span className="px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-mono text-xs">
              {filteredConfirmedProjects.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setProjectListTab("completed")}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-t-lg text-xs font-semibold border-b-2 transition-all cursor-pointer ${
              projectListTab === "completed"
                ? "border-primary text-primary bg-primary/[0.04]"
                : "border-transparent text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low"
            }`}
          >
            <Archive size={15} />
            <span>끝난 보관함</span>
            <span className="px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-mono text-xs">
              {filteredCompletedProjects.length}
            </span>
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
          />
          <input
            type="text"
            value={projectSearchQuery}
            onChange={(e) => setProjectSearchQuery(e.target.value)}
            placeholder="프로젝트 제목, 설명, 태그 검색..."
            className="w-full pl-8 pr-8 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary transition-all font-normal"
          />
          {projectSearchQuery && (
            <button
              type="button"
              onClick={() => setProjectSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface p-1 rounded cursor-pointer"
              title="검색어 지우기"
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* 진행 중인 프로젝트 탭 */}
      {projectListTab === "active" &&
        (confirmedProjects.length === 0 ? (
          <div className="py-20 px-6 rounded-2xl bg-surface-container-lowest border border-dashed border-outline-variant text-center space-y-4 max-w-xl mx-auto">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
              <FolderGit2 size={24} />
            </div>
            <div>
              <h3 className="font-bold text-base text-on-surface">진행 중인 프로젝트가 없습니다</h3>
              <p className="text-sm text-on-surface-variant font-normal mt-1 leading-relaxed">
                아이디어(백로그) 페이지에서 아이디어를 검토하고 &apos;프로젝트로 전환&apos;을
                완료하면 이곳에 프로젝트 카드가 생성됩니다.
              </p>
            </div>
            <Link
              href="/ideas"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary font-bold text-sm hover:opacity-90 transition-opacity"
            >
              <span>아이디어(백로그) 페이지로 이동</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        ) : filteredConfirmedProjects.length === 0 ? (
          <NoSearchResults
            query={projectSearchQuery}
            onReset={() => setProjectSearchQuery("")}
          />
        ) : (
          <div className="flex flex-col gap-3.5">
            {filteredConfirmedProjects.map((proj) => {
              const isSelected = activeProject?.id === proj.id;
              return (
                <div
                  key={proj.id}
                  onClick={() => onSelectProject(proj.id)}
                  onContextMenu={(e) =>
                    onOpenContextMenu(e, { kind: "project", project: proj })
                  }
                  className={`bg-surface-container-lowest hover:bg-surface-container-low border rounded-xl p-4 sm:p-5 cursor-pointer transition-all shadow-xs group flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    isSelected
                      ? "border-primary ring-1 ring-primary/20"
                      : "border-outline-variant hover:border-primary/50"
                  }`}
                >
                  <div className="space-y-2 min-w-0 flex-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h3 className="font-bold text-base sm:text-lg text-on-surface group-hover:text-primary transition-colors">
                        {proj.title}
                      </h3>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
                        {proj.status === "promoted" ? "프로젝트 전환 완료" : "진행 확정"}
                      </span>
                      {sharedRoadmapIds.has(proj.id) && (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                          공유받음
                        </span>
                      )}
                    </div>

                    {proj.description && (
                      <p className="ui-caption leading-relaxed whitespace-pre-wrap">
                        {proj.description}
                      </p>
                    )}

                    <div className="flex items-center gap-3 text-xs text-on-surface-variant font-mono pt-1">
                      <span className="flex items-center gap-1.5">
                        <CalendarIcon size={14} className="text-primary" />
                        <span>
                          {proj.startDate || "2026-10-15"} ~ {proj.endDate || "2026-11-04"}
                        </span>
                      </span>
                      <span>생성: {proj.createdAt}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onCompleteProject(proj);
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-semibold text-sm transition-colors cursor-pointer border border-outline-variant"
                      title="이 프로젝트를 완료 처리하고 끝난 보관함으로 보냅니다"
                    >
                      <CheckCheck size={14} className="text-primary" />
                      <span>완료 처리</span>
                    </button>
                    <span className="text-sm font-semibold text-primary group-hover:underline flex items-center gap-1">
                      <span>마일스톤 열기</span>
                      <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ))}

      {/* 끝난 보관함 탭 */}
      {projectListTab === "completed" &&
        (completedProjects.length === 0 ? (
          <div className="py-20 px-6 rounded-2xl bg-surface-container-lowest border border-dashed border-outline-variant text-center space-y-4 max-w-xl mx-auto">
            <div className="w-12 h-12 rounded-2xl bg-surface-container text-on-surface-variant flex items-center justify-center mx-auto">
              <Archive size={24} />
            </div>
            <div>
              <h3 className="font-bold text-base text-on-surface">보관된 완료 프로젝트가 없습니다</h3>
              <p className="text-sm text-on-surface-variant font-normal mt-1 leading-relaxed">
                진행이 끝난 프로젝트를 &apos;완료 처리&apos;하면 이곳에 안전하게 보관되며 언제든지
                다시 진행 중으로 복구할 수 있습니다.
              </p>
            </div>
          </div>
        ) : filteredCompletedProjects.length === 0 ? (
          <NoSearchResults
            query={projectSearchQuery}
            onReset={() => setProjectSearchQuery("")}
          />
        ) : (
          <div className="flex flex-col gap-3.5">
            {filteredCompletedProjects.map((proj) => (
              <div
                key={proj.id}
                onClick={() => onSelectProject(proj.id)}
                className="bg-surface-container-lowest hover:bg-surface-container-low border border-outline-variant hover:border-primary/40 rounded-xl p-4 sm:p-5 cursor-pointer transition-all shadow-xs group flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-2 min-w-0 flex-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h3 className="font-bold text-base sm:text-lg text-on-surface group-hover:text-primary transition-colors">
                      {proj.title}
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-secondary/15 text-secondary border border-secondary/30 flex items-center gap-1">
                      <CheckCircle2 size={12} />
                      <span>완료됨</span>
                    </span>
                  </div>

                  {proj.description && (
                    <p className="ui-caption leading-relaxed whitespace-pre-wrap">
                      {proj.description}
                    </p>
                  )}

                  <div className="flex items-center gap-3 text-xs text-on-surface-variant font-mono pt-1">
                    <span className="flex items-center gap-1.5">
                      <CalendarIcon size={14} className="text-primary" />
                      <span>
                        기간: {proj.startDate || "2026-10-15"} ~ {proj.endDate || "2026-11-04"}
                      </span>
                    </span>
                    {proj.completedAt && (
                      <span className="text-primary font-medium">완료일: {proj.completedAt}</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRestoreProject(proj);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-semibold text-sm transition-colors cursor-pointer border border-outline-variant"
                    title="다시 진행 중인 프로젝트로 복구합니다"
                  >
                    <RotateCcw size={14} className="text-primary" />
                    <span>다시 진행하기</span>
                  </button>
                  <span className="text-sm font-semibold text-primary group-hover:underline flex items-center gap-1">
                    <span>기록 보기</span>
                    <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        ))}
    </div>
  );
}

function NoSearchResults({ query, onReset }: { query: string; onReset: () => void }) {
  return (
    <div className="py-16 px-6 rounded-2xl bg-surface-container-lowest border border-dashed border-outline-variant text-center space-y-3 max-w-md mx-auto">
      <div className="w-10 h-10 rounded-xl bg-surface-container text-on-surface-variant flex items-center justify-center mx-auto">
        <Search size={18} />
      </div>
      <div>
        <h3 className="font-bold text-base text-on-surface">&apos;{query}&apos; 검색 결과가 없습니다</h3>
        <p className="text-sm text-on-surface-variant font-normal mt-1">
          다른 검색어로 검색해보거나 검색어를 초기화해보세요.
        </p>
      </div>
      <button
        type="button"
        onClick={onReset}
        className="px-3.5 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface text-sm font-semibold transition-colors cursor-pointer"
      >
        검색어 초기화
      </button>
    </div>
  );
}
