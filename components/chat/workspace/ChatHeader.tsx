"use client";

import Link from "next/link";
import { ShieldCheck, Users } from "lucide-react";

export function ChatHeader() {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-outline-variant">
      <div className="min-w-0 flex-1 w-full">
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <h1 className="ui-page-title text-on-surface break-keep">스터디 라운지 & 그룹 채팅</h1>
          <span className="ui-badge inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface-container text-primary border border-outline-variant font-semibold shrink-0">
            <ShieldCheck className="w-3.5 h-3.5 text-primary" />
            실시간 라운지
          </span>
        </div>
        <p className="ui-page-subtitle block mt-0.5 break-keep text-xs sm:text-sm text-on-surface-variant line-clamp-2 md:line-clamp-none">
          채널별로 구분된 실시간 채팅을 나누고, 메시지 우클릭으로 이모티콘 반응과 삭제를 이용하세요.
        </p>
      </div>

      <Link
        href="/groups"
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary font-medium ui-button hover:opacity-90 transition-all cursor-pointer self-start md:self-auto shrink-0"
      >
        <Users size={13} />
        <span>스터디 그룹 관리</span>
      </Link>
    </div>
  );
}
