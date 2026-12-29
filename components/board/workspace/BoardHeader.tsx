"use client";

import React from "react";
import Link from "next/link";
import { Calendar, Plus } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";

interface BoardHeaderProps {
  totalCount: number;
  onCreatePost: () => void;
}

export function BoardHeader({ totalCount, onCreatePost }: BoardHeaderProps) {
  return (
    <PageHeader
      title="커뮤니티"
      badge={`${totalCount}개`}
      actions={
        <>
          <Link
            href="/calendar"
            className="ui-button inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-surface-container-lowest hover:bg-surface-container-low border border-outline-variant text-on-surface shrink-0 whitespace-nowrap"
          >
            <Calendar size={13} />
            <span>캘린더</span>
          </Link>

          <button
            type="button"
            onClick={onCreatePost}
            className="ui-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Plus size={14} />
            <span>글쓰기</span>
          </button>
        </>
      }
    />
  );
}
