"use client";

import type { GroupMember } from "./types";

interface GroupMembersTabProps {
  members: GroupMember[];
}

export function GroupMembersTab({ members }: GroupMembersTabProps) {
  return (
    <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 space-y-3">
      <h3 className="ui-section-title text-on-surface">그룹 멤버 목록</h3>
      <div className="divide-y divide-outline-variant">
        {members.map((m) => (
          <div key={m.email} className="py-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center font-semibold text-xs text-primary shrink-0">
                {(m.name || m.email || "U").slice(0, 1)}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="ui-body font-semibold text-on-surface truncate">{m.name}</span>
                  {m.role === "owner" && (
                    <span className="ui-badge px-1.5 py-0.5 rounded bg-primary/10 text-primary font-semibold shrink-0">
                      스터디장
                    </span>
                  )}
                </div>
                <span className="ui-caption text-on-surface-variant font-mono truncate block">
                  {m.email}
                </span>
              </div>
            </div>

            <span className="text-[11px] text-on-surface-variant shrink-0">
              {new Date(m.joinedAt).toLocaleDateString()} 가입
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
