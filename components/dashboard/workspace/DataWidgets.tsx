"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Bookmark, FileText, Folder, Kanban } from "lucide-react";
import { CustomScrollArea } from "@/components/common/CustomScrollArea";
import type { BookmarkItem, DiaryItem, DriveFileItem, ProjectIdeaItem } from "./types";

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
          className="px-3 py-1 bg-primary/10 text-primary rounded-lg text-xs font-semibold hover:bg-primary/20 transition-colors"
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
          className="flex items-center justify-between p-1.5 rounded-lg hover:bg-surface-container-low transition-colors group text-xs sm:text-sm"
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <Bookmark className="w-3.5 h-3.5 text-primary shrink-0 group-hover:scale-110 transition-transform" />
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
          className="px-3 py-1 bg-primary/10 text-primary rounded-lg text-xs font-semibold hover:bg-primary/20 transition-colors"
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
            className="flex items-center justify-between p-1.5 rounded-lg hover:bg-surface-container-low transition-colors group text-xs sm:text-sm"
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

// 최근 파일 위젯 (/api/drive DB 실시간 연동)
export function RecentFilesWidget() {
  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let ignore = false;
    async function loadFiles() {
      try {
        const res = await fetch("/api/drive");
        if (res.ok && !ignore) {
          const data = await res.json();
          if (Array.isArray(data)) {
            setFiles(data.slice(0, 30));
          }
        }
      } catch {}
      if (!ignore) setIsLoading(false);
    }
    loadFiles();
    return () => {
      ignore = true;
    };
  }, []);

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center ui-caption">파일 로딩 중...</div>
    );
  }

  if (files.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center ui-empty-state gap-2">
        <span>아직 드라이브 문서가 없습니다.</span>
        <Link
          href="/drive"
          className="px-3 py-1 bg-primary/10 text-primary rounded-lg text-xs font-semibold hover:bg-primary/20 transition-colors"
        >
          새 문서 만들기
        </Link>
      </div>
    );
  }

  return (
    <CustomScrollArea className="h-full flex-1" viewportClassName="space-y-1.5 pr-1.5">
      {files.map((f, idx) => (
        <Link
          key={f.id || idx}
          href="/drive"
          className="flex items-center justify-between p-1.5 rounded-lg hover:bg-surface-container-low transition-colors group text-xs sm:text-sm"
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <Folder className="w-3.5 h-3.5 text-primary shrink-0" />
            <span className="truncate text-on-surface font-medium group-hover:text-primary transition-colors">
              {f.name || f.title || "무제 문서"}
            </span>
          </div>
          {f.folder && (
            <span className="text-[11px] bg-surface-container-low border border-outline-variant/60 px-1.5 py-0.5 rounded-sm text-on-surface-variant shrink-0 ml-1.5">
              {f.folder}
            </span>
          )}
        </Link>
      ))}
    </CustomScrollArea>
  );
}

// 프로젝트 위젯 (/api/ideas DB 실시간 연동)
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
            setIdeas(data.slice(0, 30));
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

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center ui-caption">프로젝트 로딩 중...</div>
    );
  }

  if (ideas.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center ui-empty-state gap-2">
        <span>등록된 프로젝트 작업이 없습니다.</span>
        <Link
          href="/projects"
          className="px-3 py-1 bg-primary/10 text-primary rounded-lg text-xs font-semibold hover:bg-primary/20 transition-colors"
        >
          새 프로젝트 기획하기
        </Link>
      </div>
    );
  }

  return (
    <CustomScrollArea className="h-full flex-1" viewportClassName="space-y-1.5 pr-1.5">
      {ideas.map((item) => (
        <Link
          key={item._id || item.id}
          href="/projects"
          className="flex items-center justify-between p-1.5 rounded-lg hover:bg-surface-container-low transition-colors group text-xs sm:text-sm"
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
  );
}
