"use client";

import Link from "next/link";
import { Users, Hash, ExternalLink } from "lucide-react";
import { CHAT_CHANNELS, type GroupSummary } from "./types";

interface ChatMobileChannelBarProps {
  activeChannel: string;
  onSelectChannel: (channel: string) => void;
}

export function ChatMobileChannelBar({
  activeChannel,
  onSelectChannel,
}: ChatMobileChannelBarProps) {
  return (
    <div className="flex md:hidden items-center gap-1.5 overflow-x-auto no-scrollbar scrollbar-none pb-1">
      {CHAT_CHANNELS.map((ch) => (
        <button
          key={ch}
          type="button"
          onClick={() => onSelectChannel(ch)}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            activeChannel === ch
              ? "bg-primary text-on-primary"
              : "bg-surface-container-low text-on-surface-variant hover:text-on-surface border border-outline-variant"
          }`}
        >
          #{ch}
        </button>
      ))}
    </div>
  );
}

interface ChatSidebarProps {
  activeChannel: string;
  myGroups: GroupSummary[];
  onSelectChannel: (channel: string) => void;
}

export function ChatSidebar({
  activeChannel,
  myGroups,
  onSelectChannel,
}: ChatSidebarProps) {
  return (
    <div className="hidden md:flex md:col-span-4 bg-surface-container-lowest border border-outline-variant rounded-xl p-3 flex-col justify-between overflow-y-auto">
      <div className="space-y-4">
        <div>
          <span className="ui-caption font-bold text-on-surface-variant px-1 block mb-1">
            공개 라운지 채널
          </span>
          <div className="space-y-1">
            {CHAT_CHANNELS.map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => onSelectChannel(ch)}
                className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg ui-body transition-colors cursor-pointer text-left ${
                  activeChannel === ch
                    ? "bg-surface-container text-primary font-semibold"
                    : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
                }`}
              >
                <Hash
                  size={14}
                  className={activeChannel === ch ? "text-primary" : "text-on-surface-variant"}
                />
                <span>{ch}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="pt-2 border-t border-outline-variant">
          <div className="flex items-center justify-between px-1 mb-1.5">
            <span className="ui-caption font-bold text-on-surface-variant">
              내 스터디 그룹 ({myGroups.length})
            </span>
            <Link href="/groups" className="text-[11px] text-primary hover:underline">
              전체보기
            </Link>
          </div>

          {myGroups.length === 0 ? (
            <div className="p-3 text-center bg-surface-container-low rounded-lg text-xs text-on-surface-variant">
              참여 중인 스터디 그룹이 없습니다.
            </div>
          ) : (
            <div className="space-y-1">
              {myGroups.map((g) => (
                <Link
                  key={g._id}
                  href={`/groups/${g._id}`}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg bg-surface-container-low hover:bg-surface-container border border-outline-variant/60 text-xs transition-colors group"
                >
                  <div className="flex items-center gap-1.5">
                    <Users size={12} className="text-secondary" />
                    <span className="font-semibold text-on-surface group-hover:text-primary transition-colors">
                      {g.name}
                    </span>
                  </div>
                  <ExternalLink size={11} className="text-on-surface-variant" />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="p-2.5 bg-surface-container-low rounded-lg text-xs text-on-surface-variant">
        메시지를 우클릭하면 이모티콘 반응 추가·복사·삭제가 가능합니다.
      </div>
    </div>
  );
}
