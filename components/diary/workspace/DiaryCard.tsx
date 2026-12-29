/* eslint-disable @next/next/no-img-element */
"use client";

import React from "react";
import {
  BookCopy,
  ChevronDown,
  ChevronUp,
  Edit3,
  Image as ImageIcon,
  Maximize2,
  Sun,
} from "lucide-react";
import { WEATHER_OPTIONS } from "./constants";
import type { DiaryContextMenuTarget, DiaryType } from "./types";
import { isTodayDiary, normalizeDiaryItems } from "./utils";

interface DiaryCardProps {
  diary: DiaryType;
  isExpanded: boolean;
  onToggleExpand: (id: string) => void;
  onExportToNote: (diary: DiaryType) => void;
  onEdit: (diary: DiaryType) => void;
  onViewImage: (url: string) => void;
  onContextMenu: (e: React.MouseEvent, target: DiaryContextMenuTarget) => void;
}

export function DiaryCard({
  diary,
  isExpanded,
  onToggleExpand,
  onExportToNote,
  onEdit,
  onViewImage,
  onContextMenu,
}: DiaryCardProps) {
  const isToday = isTodayDiary(diary.createdAt);
  const dateFormatted = new Date(diary.createdAt).toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "short",
  });

  const weatherObj = WEATHER_OPTIONS.find((w) => w.id === diary.weather);
  const WeatherIcon = weatherObj?.icon || Sun;
  const itemsList = normalizeDiaryItems(diary);
  const primaryItem = itemsList[0];
  const totalImageCount = itemsList.reduce((acc, it) => acc + (it.images?.length || 0), 0);

  return (
    <article
      onContextMenu={(e) => onContextMenu(e, { kind: "diary", diary, expanded: isExpanded })}
      className="py-3.5 group"
    >
      {/* 행 전체 클릭 시 펼치기 / 접기 토글 (접힌 상태에서는 제목만 노출) */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => onToggleExpand(diary._id)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onToggleExpand(diary._id);
          }
        }}
        className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2 cursor-pointer rounded-md px-2 py-1 -mx-2 hover:bg-surface-container-low/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <time className="text-xs text-on-surface-variant tabular-nums shrink-0 w-[132px]">
            {dateFormatted}
          </time>
          <span className="text-sm font-semibold text-on-surface truncate group-hover:text-primary transition-colors">
            {primaryItem.title}
          </span>
          {isToday && (
            <span className="px-1.5 py-0.5 rounded-sm text-[11px] font-medium bg-primary-container text-on-primary-container shrink-0">
              오늘
            </span>
          )}
          {totalImageCount > 0 && (
            <span className="inline-flex items-center gap-1 text-[11px] text-on-surface-variant tabular-nums shrink-0">
              <ImageIcon size={12} />
              {totalImageCount}
            </span>
          )}
        </div>

        <div
          className="flex items-center gap-1.5 shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          <span className="inline-flex items-center gap-1 text-xs text-on-surface-variant pr-1">
            <WeatherIcon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{weatherObj?.label || "맑음"}</span>
          </span>

          <button
            type="button"
            onClick={() => onExportToNote(diary)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-on-surface-variant hover:text-primary hover:bg-surface-container transition-colors cursor-pointer"
            title="지식노트로 복사"
          >
            <BookCopy size={12} />
            <span>노트 복사</span>
          </button>

          {isToday && (
            <button
              type="button"
              onClick={() => onEdit(diary)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
              title="오늘 일기 수정"
            >
              <Edit3 size={12} />
              <span>수정</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onToggleExpand(diary._id)}
            aria-label={isExpanded ? "접기" : "펼치기"}
            className="p-1 rounded-md text-on-surface-variant hover:text-primary hover:bg-surface-container transition-colors cursor-pointer"
          >
            {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
        </div>
      </div>

      {/* 펼쳤을 때만 본문·사진 표시 */}
      {isExpanded && (
        <div
          onClick={() => onToggleExpand(diary._id)}
          className="mt-3 pt-3 pl-2 sm:pl-[142px] pr-2 border-t border-outline-variant/50 space-y-5 cursor-pointer"
          title="클릭하여 접기"
        >
          {itemsList.map((item, idx) => (
            <div key={item._id || idx} className="space-y-2">
              {idx > 0 && (
                <h3 className="text-sm font-bold text-on-surface leading-snug">
                  {item.title}
                </h3>
              )}
              <p className="text-sm text-on-surface/90 whitespace-pre-wrap leading-7 max-w-3xl">
                {item.content}
              </p>

              {item.images && item.images.length > 0 && (
                <div
                  className="pt-1 grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-w-3xl"
                  onClick={(e) => e.stopPropagation()}
                >
                  {item.images.map((imgUrl, imgIdx) => (
                    <button
                      type="button"
                      key={`${imgUrl}-${imgIdx}`}
                      onClick={() => onViewImage(imgUrl)}
                      className="relative aspect-video rounded-md overflow-hidden border border-outline-variant bg-surface-container-low cursor-pointer group/img hover:border-primary/60 transition-colors"
                    >
                      <img
                        src={imgUrl}
                        alt={`첨부 사진 ${imgIdx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute inset-0 bg-black/35 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center text-white">
                        <Maximize2 size={15} />
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </article>
  );
}
