"use client";

import React from "react";
import Link from "next/link";
import { Calendar, Plus } from "lucide-react";

interface BoardHeaderProps {
  onCreatePost: () => void;
}

export function BoardHeader({ onCreatePost }: BoardHeaderProps) {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-outline-variant">
      <div className="min-w-0 flex-1 w-full">
        <h1 className="ui-page-title text-on-surface break-keep">커뮤니티 광장</h1>
        <p className="ui-page-subtitle block mt-0.5 break-keep text-xs sm:text-sm text-on-surface-variant line-clamp-2 md:line-clamp-none">
          자유로운 소통과 토론, 질문과 정보 공유, 프로젝트 동료 모집까지 폭넓은 이야기를 나누세요. (마크다운 지원)
        </p>
      </div>

      <div className="flex items-center gap-2 shrink-0 self-start md:self-auto">
        <Link
          href="/calendar"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-container hover:bg-surface-container-high border border-outline-variant text-on-surface font-medium ui-button transition-colors cursor-pointer text-xs"
        >
          <Calendar size={13} className="text-primary" />
          <span>캘린더 보기</span>
        </Link>

        <button
          type="button"
          onClick={onCreatePost}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary font-medium ui-button hover:opacity-90 transition-all cursor-pointer text-xs"
        >
          <Plus size={13} />
          <span>글쓰기</span>
        </button>
      </div>
    </div>
  );
}
