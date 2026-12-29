"use client";

import React from "react";
import Link from "next/link";
import { Archive, FolderGit2, LayoutGrid, List, Plus, Share2, Users } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { SaveStatusIndicator, type SaveStatus } from "@/components/common/SaveStatusIndicator";
import type { BacklogViewMode, BacklogWorkspace } from "./types";

interface BacklogHeaderProps {
  activeCount: number;
  completedCount: number;
  viewMode: BacklogViewMode;
  onChangeViewMode: (mode: BacklogViewMode) => void;
  saveStatus: SaveStatus;
  savedTimeStr: string;
  myCollabRole: "owner" | "editor" | "viewer";
  workspaces: BacklogWorkspace[];
  activeWorkspaceOwner: string;
  onSelectWorkspace: (ownerEmail: string) => void;
  onOpenArchive: () => void;
  onOpenShareModal: () => void;
  onOpenCreateModal: () => void;
}

export function BacklogHeader({
  activeCount,
  completedCount,
  viewMode,
  onChangeViewMode,
  saveStatus,
  savedTimeStr,
  myCollabRole,
  workspaces,
  activeWorkspaceOwner,
  onSelectWorkspace,
  onOpenArchive,
  onOpenShareModal,
  onOpenCreateModal,
}: BacklogHeaderProps) {
  return (
    <>
      <PageHeader
        title="아이디어 (백로그)"
        badge={`${activeCount}개`}
        actions={
          <>
            <SaveStatusIndicator status={saveStatus} savedAt={savedTimeStr} />

            {myCollabRole === "viewer" && (
              <span className="px-2 py-1 rounded bg-surface-container text-on-surface-variant text-xs shrink-0">
                읽기 전용
              </span>
            )}

            <div className="inline-flex items-center rounded-md border border-outline-variant bg-surface-container-lowest p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => onChangeViewMode("list")}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                  viewMode === "list"
                    ? "bg-primary/10 text-primary"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <List size={13} />
                <span>리스트</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeViewMode("kanban")}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                  viewMode === "kanban"
                    ? "bg-primary/10 text-primary"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <LayoutGrid size={13} />
                <span>칸반</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenArchive}
              className="ui-button inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Archive size={13} />
              <span>보관함</span>
              <span className="text-[11px] tabular-nums text-on-surface-variant">{completedCount}</span>
            </button>

            <button
              type="button"
              onClick={onOpenShareModal}
              className="ui-button inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Share2 size={13} />
              <span>공유</span>
            </button>

            <Link
              href="/projects"
              className="ui-button inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface shrink-0 whitespace-nowrap"
            >
              <FolderGit2 size={13} />
              <span>로드맵</span>
            </Link>

            <button
              type="button"
              onClick={onOpenCreateModal}
              className="ui-button inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary hover:opacity-90 text-on-primary rounded-md cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Plus size={14} />
              <span>새 항목</span>
            </button>
          </>
        }
      />

      {workspaces.length > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scrollbar-none">
          <span className="text-xs text-on-surface-variant inline-flex items-center gap-1 shrink-0 mr-1">
            <Users size={12} />
            워크스페이스
          </span>
          {workspaces.map((ws) => {
            const active = ws.ownerEmail === activeWorkspaceOwner;
            return (
              <button
                key={ws.ownerEmail}
                type="button"
                onClick={() => onSelectWorkspace(ws.ownerEmail)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer shrink-0 ${
                  active
                    ? "bg-primary/10 text-primary border-primary/40"
                    : "bg-surface-container-lowest text-on-surface-variant border-outline-variant hover:text-on-surface"
                }`}
              >
                {ws.isOwn ? "내 백로그" : ws.targetTitle}
                {!ws.isOwn && (
                  <span className="ml-1 opacity-75">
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
