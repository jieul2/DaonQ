"use client";

import Link from "next/link";
import { Hash, Users } from "lucide-react";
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
    <div className="flex md:hidden items-center gap-1.5 overflow-x-auto no-scrollbar scrollbar-none border-b border-outline-variant px-3 py-2 bg-surface-container-low/40 shrink-0">
      {CHAT_CHANNELS.map((ch) => {
        const active = activeChannel === ch;
        return (
          <button
            key={ch}
            type="button"
            onClick={() => onSelectChannel(ch)}
            className={`px-2.5 py-1 rounded-md text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              active
                ? "bg-primary/12 text-primary font-semibold"
                : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low"
            }`}
          >
            # {ch}
          </button>
        );
      })}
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
    <aside className="hidden md:flex flex-col bg-surface-container-low/35 overflow-y-auto py-3 px-2 space-y-5">
      <div className="space-y-1">
        <span className="px-2.5 block text-[11px] font-medium text-on-surface-variant">
          채널
        </span>
        <nav className="space-y-0.5">
          {CHAT_CHANNELS.map((ch) => {
            const active = activeChannel === ch;
            return (
              <button
                key={ch}
                type="button"
                onClick={() => onSelectChannel(ch)}
                className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm transition-colors cursor-pointer text-left ${
                  active
                    ? "bg-primary/10 text-primary font-medium"
                    : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
                }`}
              >
                <Hash size={14} className="shrink-0 opacity-75" />
                <span className="truncate">{ch}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-1 pt-3 border-t border-outline-variant/70">
        <div className="flex items-center justify-between px-2.5">
          <span className="text-[11px] font-medium text-on-surface-variant">
            스터디 그룹
          </span>
          <Link href="/groups" className="text-[11px] text-primary hover:underline">
            전체
          </Link>
        </div>

        {myGroups.length === 0 ? (
          <p className="px-2.5 py-2 text-xs text-on-surface-variant/75">
            참여 중인 그룹 없음
          </p>
        ) : (
          <div className="space-y-0.5">
            {myGroups.map((g) => (
              <Link
                key={g._id}
                href={`/groups/${g._id}`}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors"
              >
                <Users size={13} className="shrink-0 opacity-75" />
                <span className="truncate">{g.name}</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
