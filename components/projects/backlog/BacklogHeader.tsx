"use client";

import React from "react";
import Link from "next/link";
import { Plus, ArrowRight, FolderGit2, Share2, Users } from "lucide-react";
import { SaveStatusIndicator, type SaveStatus } from "@/components/common/SaveStatusIndicator";
import type { BacklogWorkspace } from "./types";

interface BacklogHeaderProps {
  totalCount: number;
  saveStatus: SaveStatus;
  savedTimeStr: string;
  myCollabRole: "owner" | "editor" | "viewer";
  workspaces: BacklogWorkspace[];
  activeWorkspaceOwner: string;
  onSelectWorkspace: (ownerEmail: string) => void;
  onOpenShareModal: () => void;
  onOpenCreateModal: () => void;
}

export function BacklogHeader({
  totalCount,
  saveStatus,
  savedTimeStr,
  myCollabRole,
  workspaces,
  activeWorkspaceOwner,
  onSelectWorkspace,
  onOpenShareModal,
  onOpenCreateModal,
}: BacklogHeaderProps) {
  return (
    <>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-outline-variant">
        <div className="min-w-0 flex-1 w-full">
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            <h1 className="ui-page-title break-keep">아이디어 (백로그)</h1>
            <span className="ui-badge px-2.5 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-mono shrink-0">
              {totalCount}개
            </span>
          </div>
          <p className="ui-page-subtitle mt-0.5 break-keep text-xs sm:text-sm text-on-surface-variant line-clamp-2 lg:line-clamp-none">
            등록된 아이디어를 칸반 보드에서 검토하고, 진행 확정된 항목을{" "}
            <strong>프로젝트</strong>로 전환하여 로드맵을 관리할 수 있습니다.
          </p>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar scrollbar-none flex-nowrap py-1 max-w-full w-full lg:w-auto lg:shrink-0 text-sm">
          <SaveStatusIndicator status={saveStatus} savedAt={savedTimeStr} />

          {myCollabRole === "viewer" && (
            <span className="ui-badge px-2.5 py-1 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 shrink-0">
              읽기 전용
            </span>
          )}

          <button
            type="button"
            onClick={onOpenShareModal}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold border border-primary/30 bg-primary/10 hover:bg-primary/20 text-primary transition-colors cursor-pointer text-xs shrink-0"
            title="회원 이메일을 입력하여 기능 백로그 협업 공유"
          >
            <Share2 size={13} />
            <span>공유 · 협업</span>
          </button>

          <Link
            href="/projects"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-container-low hover:bg-surface-container border border-outline-variant font-medium text-on-surface transition-colors"
            title="프로젝트 로드맵 타임라인으로 이동"
          >
            <FolderGit2 size={14} className="text-primary" />
            <span>로드맵 보기</span>
            <ArrowRight size={13} className="text-on-surface-variant" />
          </Link>

          <button
            type="button"
            onClick={onOpenCreateModal}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-primary hover:opacity-90 text-on-primary font-semibold rounded-md transition-all cursor-pointer"
          >
            <Plus size={15} />
            <span>새 백로그</span>
          </button>
        </div>
      </div>

      {workspaces.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar scrollbar-none py-1">
          <span className="ui-caption font-semibold flex items-center gap-1 shrink-0">
            <Users size={13} className="text-primary" />
            워크스페이스:
          </span>
          {workspaces.map((ws) => {
            const active = ws.ownerEmail === activeWorkspaceOwner;
            return (
              <button
                key={ws.ownerEmail}
                type="button"
                onClick={() => onSelectWorkspace(ws.ownerEmail)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer shrink-0 flex items-center gap-1.5 ${
                  active
                    ? "bg-primary text-on-primary border-primary shadow-xs"
                    : "bg-surface-container-low text-on-surface-variant border-outline-variant hover:text-on-surface"
                }`}
              >
                <span>{ws.isOwn ? "내 백로그" : ws.targetTitle}</span>
                {!ws.isOwn && (
                  <span className="text-[10px] opacity-80">
                    ({ws.role === "viewer" ? "읽기" : "편집"})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}
