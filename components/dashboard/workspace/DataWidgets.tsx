"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { Bookmark, FileText, Kanban } from "lucide-react";
import { CustomScrollArea } from "@/components/common/CustomScrollArea";
import type { BookmarkItem, DiaryItem, ProjectIdeaItem } from "./types";

const COMPLETED_STATUS_SET = new Set(["completed", "done", "archived", "완료", "완료됨", "보관", "보관됨"]);
const MAX_ACTIVE_PROJECTS = 8;

// 북마크 위젯 (/api/bookmarks DB 실시간 연동)
export function BookmarksWidget() {
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let ignore = false;
    async function loadBookmarks() {
      try {
        const res = await fetch("/api/bookmarks");
        if (res.ok && !ignore) {
          const data = await res.json();
          if (Array.isArray(data)) {
            setBookmarks(data.slice(0, 30));
          }
        }
      } catch {}
      if (!ignore) setIsLoading(false);
    }
    loadBookmarks();
    return () => {
      ignore = true;
    };
  }, []);

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center ui-caption">북마크 로딩 중...</div>
    );
  }

  if (bookmarks.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center ui-empty-state gap-2">
        <span>저장된 북마크가 없습니다.</span>
        <Link
          href="/bookmarks"
          className="px-3 py-1 bg-primary/10 text-primary rounded-md text-xs font-semibold hover:bg-primary/20 transition-colors"
        >
          북마크 추가하기
        </Link>
      </div>
    );
  }

  return (
    <CustomScrollArea className="h-full flex-1" viewportClassName="space-y-1.5 pr-1.5">
      {bookmarks.map((bm) => (
        <a
          key={bm.id}
          href={bm.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between p-1.5 rounded-md hover:bg-surface-container-low transition-colors group text-xs sm:text-sm"
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <Bookmark className="w-3.5 h-3.5 text-primary shrink-0" />
            <span className="truncate text-on-surface font-medium group-hover:text-primary transition-colors">
              {bm.title}
            </span>
          </div>
          {bm.category && (
            <span className="text-[11px] bg-surface-container-low border border-outline-variant/60 px-1.5 py-0.5 rounded-sm text-on-surface-variant shrink-0 ml-1.5">
              {bm.category}
            </span>
          )}
        </a>
      ))}
    </CustomScrollArea>
  );
}

// 즐겨찾기 노트 위젯 (/api/diary DB 실시간 연동)
export function FavoriteNotesWidget() {
  const [diaries, setDiaries] = useState<DiaryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let ignore = false;
    async function loadDiaries() {
      try {
        const res = await fetch("/api/diary");
        if (res.ok && !ignore) {
          const data = await res.json();
          if (Array.isArray(data)) {
            setDiaries(data.slice(0, 30));
          }
        }
      } catch {}
      if (!ignore) setIsLoading(false);
    }
    loadDiaries();
    return () => {
      ignore = true;
    };
  }, []);

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center ui-caption">노트 로딩 중...</div>
    );
  }

  if (diaries.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center ui-empty-state gap-2">
        <span>작성된 일기나 노트가 없습니다.</span>
        <Link
          href="/diary"
          className="px-3 py-1 bg-primary/10 text-primary rounded-md text-xs font-semibold hover:bg-primary/20 transition-colors"
        >
          첫 일기 작성하기
        </Link>
      </div>
    );
  }

  return (
    <CustomScrollArea className="h-full flex-1" viewportClassName="space-y-1.5 pr-1.5">
      {diaries.map((d, idx) => {
        const firstItem = Array.isArray(d.items) && d.items.length > 0 ? d.items[0] : null;
        const firstItemContent = typeof firstItem === "string" ? firstItem : firstItem?.content;
        const displayTitle =
          d.title ||
          (firstItem && typeof firstItem === "object" && firstItem.title ? firstItem.title : "") ||
          (firstItemContent ? String(firstItemContent).slice(0, 30) : "") ||
          (d.content ? String(d.content).slice(0, 30) : "") ||
          "기록된 일기";

        const rawDate = d.date || d.createdAt;
        let dateStr = "";
        if (rawDate) {
          const dObj = new Date(rawDate);
          if (!isNaN(dObj.getTime())) {
            dateStr = `${dObj.getMonth() + 1}/${dObj.getDate()}`;
          }
        }

        return (
          <Link
            key={d._id || idx}
            href="/diary"
            className="flex items-center justify-between p-1.5 rounded-md hover:bg-surface-container-low transition-colors group text-xs sm:text-sm"
          >
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <FileText className="w-3.5 h-3.5 text-primary shrink-0" />
              <span className="truncate text-on-surface font-medium group-hover:text-primary transition-colors">
                {displayTitle}
              </span>
            </div>
            {dateStr && (
              <span className="text-[11px] tabular-nums text-on-surface-variant shrink-0 ml-1.5">
                {dateStr}
              </span>
            )}
          </Link>
        );
      })}
    </CustomScrollArea>
  );
}

// 프로젝트 위젯 (/api/ideas DB 실시간 연동, 진행 중인 항목만 최대 8건 표시)
export function ProjectsWidget() {
  const [ideas, setIdeas] = useState<ProjectIdeaItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let ignore = false;
    async function loadIdeas() {
      try {
        const res = await fetch("/api/ideas");
        if (res.ok && !ignore) {
          const data = await res.json();
          if (Array.isArray(data)) {
            setIdeas(data);
          }
        }
      } catch {}
      if (!ignore) setIsLoading(false);
    }
    loadIdeas();
    return () => {
      ignore = true;
    };
  }, []);

  const activeIdeas = useMemo(
    () =>
      ideas.filter((item) => {
        const statusKey = (item.status || "").trim().toLowerCase();
        return !COMPLETED_STATUS_SET.has(statusKey);
      }),
    [ideas]
  );

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center ui-caption">프로젝트 로딩 중...</div>
    );
  }

  if (activeIdeas.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center ui-empty-state gap-2">
        <span>진행 중인 프로젝트 항목이 없습니다.</span>
        <Link
          href="/projects"
          className="px-3 py-1 bg-primary/10 text-primary rounded-md text-xs font-semibold hover:bg-primary/20 transition-colors"
        >
          프로젝트 보기
        </Link>
      </div>
    );
  }

  const visibleItems = activeIdeas.slice(0, MAX_ACTIVE_PROJECTS);
  const remainingCount = activeIdeas.length - visibleItems.length;

  return (
    <div className="flex flex-col h-full min-h-0">
      <CustomScrollArea
        className="flex-1 min-h-0"
        viewportClassName="divide-y divide-outline-variant/50 pr-1.5"
      >
        {visibleItems.map((item) => (
          <Link
            key={item._id || item.id}
            href="/projects"
            className="flex items-center justify-between gap-2 py-2 px-1.5 -mx-1.5 rounded-md hover:bg-surface-container-low/60 transition-colors group text-xs sm:text-sm"
          >
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <Kanban className="w-3.5 h-3.5 text-primary shrink-0" />
              <span className="truncate text-on-surface font-medium group-hover:text-primary transition-colors">
                {item.title}
              </span>
            </div>
            <span className="text-[11px] font-medium px-1.5 py-0.5 rounded-sm bg-surface-container-low border border-outline-variant/60 text-on-surface-variant shrink-0">
              {item.status || "진행중"}
            </span>
          </Link>
        ))}
      </CustomScrollArea>

      {remainingCount > 0 && (
        <div className="pt-2 border-t border-outline-variant/60 text-right">
          <Link
            href="/projects"
            className="text-[11px] text-on-surface-variant hover:text-primary tabular-nums transition-colors"
          >
            진행 중 항목 외 {remainingCount}건
          </Link>
        </div>
      )}
    </div>
  );
}
