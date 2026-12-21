"use client";

import {
  ArrowLeft,
  ChevronDown,
  Clock,
  DoorOpen,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Share2,
} from "lucide-react";
import { SaveStatusIndicator, type SaveStatus } from "@/components/common/SaveStatusIndicator";
import type { CanvasRoom } from "./types";

interface CanvasWorkspaceHeaderProps {
  currentRoom: CanvasRoom;
  rooms: CanvasRoom[];
  activeRoomId: string;
  isRoomMenuOpen: boolean;
  onToggleRoomMenu: () => void;
  onBackToGallery: () => void;
  onSelectRoom: (roomId: string, title: string) => void;
  onOpenCreateModal: () => void;
  timerStr: string;
  isTimerRunning: boolean;
  onToggleTimer: () => void;
  onResetTimer: () => void;
  saveStatus: SaveStatus;
  savedTimeStr: string;
  canEditRoom: boolean;
  onOpenShareModal: () => void;
}

export function CanvasWorkspaceHeader({
  currentRoom,
  rooms,
  activeRoomId,
  isRoomMenuOpen,
  onToggleRoomMenu,
  onBackToGallery,
  onSelectRoom,
  onOpenCreateModal,
  timerStr,
  isTimerRunning,
  onToggleTimer,
  onResetTimer,
  saveStatus,
  savedTimeStr,
  canEditRoom,
  onOpenShareModal,
}: CanvasWorkspaceHeaderProps) {
  return (
    <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-3 border-b border-outline-variant">
      <div className="flex items-start sm:items-center gap-2 flex-wrap sm:flex-nowrap min-w-0 flex-1 w-full">
        {/* 목록으로 돌아가기 버튼 */}
        <button
          type="button"
          onClick={onBackToGallery}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-container hover:bg-surface-container-high border border-outline-variant text-xs font-bold text-on-surface transition-colors cursor-pointer mr-1 shadow-xs shrink-0 mt-0.5 sm:mt-0"
          title="캔버스 목록으로 돌아가기"
        >
          <ArrowLeft size={14} className="text-primary" />
          <span>목록으로</span>
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            <h1 className="ui-page-title text-on-surface break-keep truncate max-w-[240px] sm:max-w-md md:max-w-xl">
              {currentRoom.title}
            </h1>
            <span className="ui-badge px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold shrink-0">
              {currentRoom.category}
            </span>

            {/* 회의실 선택 드롭다운 */}
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={onToggleRoomMenu}
                className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-surface-container hover:bg-surface-container-high border border-outline-variant text-[11px] font-semibold text-on-surface transition-colors cursor-pointer"
              >
                <DoorOpen size={12} className="text-primary" />
                <span>룸 전환</span>
                <ChevronDown size={10} className="text-on-surface-variant" />
              </button>

              {isRoomMenuOpen && (
                <div className="absolute left-0 mt-1.5 w-64 bg-surface-container-lowest border border-outline-variant rounded-xl shadow-md p-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
                  <div className="px-2 py-1 text-[11px] font-bold text-on-surface-variant border-b border-outline-variant/60 mb-1">
                    회의실 선택 ({rooms.length})
                  </div>
                  <div className="max-h-48 overflow-y-auto space-y-1">
                    {rooms.map((r) => (
                      <button
                        key={r.roomId}
                        type="button"
                        onClick={() => onSelectRoom(r.roomId, r.title)}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between cursor-pointer transition-colors ${
                          activeRoomId === r.roomId
                            ? "bg-primary text-on-primary font-bold"
                            : "hover:bg-surface-container-low text-on-surface"
                        }`}
                      >
                        <span className="truncate">{r.title}</span>
                        <span className="text-[10px] opacity-70 ml-1 shrink-0">{r.category}</span>
                      </button>
                    ))}
                  </div>
                  <div className="pt-1.5 border-t border-outline-variant/60 mt-1">
                    <button
                      type="button"
                      onClick={onOpenCreateModal}
                      className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-xs font-semibold text-primary cursor-pointer transition-colors"
                    >
                      <Plus size={12} />
                      <span>새 회의실 개설</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
          <span className="ui-page-subtitle block mt-0.5 text-xs sm:text-sm text-on-surface-variant line-clamp-2 md:line-clamp-none break-keep">
            피그마처럼 자유롭게 포스트잇을 붙이고, 실시간 스티커 투표 및 회의 아젠다를 관리하세요. (Ctrl + 휠로 캔버스 줌)
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar scrollbar-none flex-nowrap py-1 max-w-full w-full xl:w-auto xl:shrink-0 text-sm">
        {/* 회의 타이머 위젯 */}
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-container border border-outline-variant text-on-surface">
          <Clock size={13} className="text-primary" />
          <span className="font-mono text-xs font-bold">{timerStr}</span>
          <button
            type="button"
            onClick={onToggleTimer}
            className="p-1 hover:bg-surface-container-high rounded cursor-pointer text-primary"
            title={isTimerRunning ? "일시정지" : "시작"}
          >
            {isTimerRunning ? <Pause size={12} /> : <Play size={12} />}
          </button>
          <button
            type="button"
            onClick={onResetTimer}
            className="p-1 hover:bg-surface-container-high rounded cursor-pointer text-on-surface-variant"
            title="15분 리셋"
          >
            <RotateCcw size={11} />
          </button>
        </div>

        <SaveStatusIndicator status={saveStatus} savedAt={savedTimeStr} />

        {!canEditRoom && (
          <span className="ui-badge px-2.5 py-1 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 shrink-0">
            읽기 전용
          </span>
        )}

        <button
          type="button"
          onClick={onOpenShareModal}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary/10 hover:bg-primary/20 text-primary border border-primary/30 text-xs font-bold transition-colors cursor-pointer shrink-0"
          title="회원 이메일을 입력하여 이 회의실 협업 공유"
        >
          <Share2 size={13} />
          <span>공유 · 협업</span>
        </button>
      </div>
    </div>
  );
}
