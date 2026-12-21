/* eslint-disable @next/next/no-img-element */
"use client";

import React from "react";
import {
  BookCopy,
  Calendar,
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

  if (!isExpanded) {
    return (
      <div
        onClick={() => onToggleExpand(diary._id)}
        onContextMenu={(e) => onContextMenu(e, { kind: "diary", diary, expanded: false })}
        className="h-[156px] p-3 rounded-lg bg-surface-container-lowest border border-outline-variant flex flex-col justify-between hover:border-primary/50 transition-colors cursor-pointer group shadow-2xs"
        title="클릭하여 일기 상세 내용 열기"
      >
        <div className="flex items-center justify-between border-b border-outline-variant/60 pb-2 gap-1.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
            <span className="font-semibold text-xs text-on-surface truncate">{dateFormatted}</span>
            {isToday && (
              <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-primary/10 text-primary border border-primary/20 shrink-0">
                오늘
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <div className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-surface-container text-[11px] font-medium text-on-surface-variant border border-outline-variant">
              <WeatherIcon className="w-3 h-3 text-primary" />
              <span>{weatherObj?.label || "맑음"}</span>
            </div>
          </div>
        </div>

        <div className="flex-1 my-1.5 overflow-hidden">
          <h4 className="font-semibold text-xs sm:text-sm text-on-surface truncate group-hover:text-primary transition-colors">
            {primaryItem.title}
          </h4>
          <p className="text-[11px] text-on-surface-variant font-light line-clamp-2 leading-relaxed mt-1">
            {primaryItem.content || "기록된 회고 내용이 없습니다."}
          </p>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-outline-variant/60 text-xs text-on-surface-variant">
          <div className="flex items-center gap-1.5 flex-wrap">
            {totalImageCount > 0 && (
              <span className="flex items-center gap-1 text-[10px] bg-surface-container border border-outline-variant px-1.5 py-0.5 rounded font-medium text-on-surface-variant">
                <ImageIcon size={11} className="text-primary" />
                <span>사진 {totalImageCount}장</span>
              </span>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onExportToNote(diary);
              }}
              className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-surface-container hover:bg-primary/10 text-on-surface-variant hover:text-primary text-[10px] font-medium border border-outline-variant hover:border-primary/30 transition-colors cursor-pointer"
              title="이 일기를 지식노트로 복사/내보내기"
            >
              <BookCopy size={10} />
              <span>노트로 복사</span>
            </button>
            {isToday && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(diary);
                }}
                className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface text-[10px] font-medium border border-outline-variant transition-colors cursor-pointer"
                title="오늘 일기 수정"
              >
                <Edit3 size={10} />
                <span>수정</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-0.5 text-[11px] text-primary font-medium group-hover:underline">
            <span>열기</span>
            <ChevronDown size={13} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      onContextMenu={(e) => onContextMenu(e, { kind: "diary", diary, expanded: true })}
      className="min-h-[156px] p-3.5 sm:p-4 rounded-lg bg-surface-container-lowest border border-primary/50 ring-1 ring-primary/20 flex flex-col justify-between transition-all gap-3 shadow-sm"
    >
      <div className="flex items-center justify-between border-b border-outline-variant/60 pb-2.5 gap-2 flex-wrap">
        <div className="flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-primary" />
          <span className="font-semibold text-xs sm:text-sm text-on-surface">{dateFormatted}</span>
          {isToday && (
            <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-primary/10 text-primary border border-primary/20">
              오늘
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => onExportToNote(diary)}
            className="flex items-center gap-1 px-2 py-0.5 rounded bg-surface-container hover:bg-primary/10 text-on-surface-variant hover:text-primary text-[11px] font-medium border border-outline-variant hover:border-primary/30 transition-colors cursor-pointer"
            title="이 일기를 지식노트로 복사/내보내기"
          >
            <BookCopy size={11} />
            <span>지식노트로 내보내기</span>
          </button>

          <div className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-surface-container text-[11px] font-medium text-on-surface-variant border border-outline-variant">
            <WeatherIcon className="w-3 h-3 text-primary" />
            <span>{weatherObj?.label || "맑음"}</span>
          </div>

          {isToday && (
            <button
              type="button"
              onClick={() => onEdit(diary)}
              className="flex items-center gap-1 px-2 py-0.5 rounded bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface text-[11px] font-medium border border-outline-variant transition-colors cursor-pointer"
              title="오늘 일기 수정"
            >
              <Edit3 size={11} />
              <span>수정</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onToggleExpand(diary._id)}
            className="flex items-center gap-0.5 px-2 py-0.5 rounded bg-surface-container-low hover:bg-surface-container text-on-surface-variant text-[11px] font-medium border border-outline-variant transition-colors cursor-pointer"
            title="카드 접기"
          >
            <ChevronUp size={12} />
            <span>접기</span>
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {itemsList.map((item, idx) => (
          <div key={item._id || idx} className="flex flex-col gap-1.5">
            <h4 className="font-semibold text-sm sm:text-base text-on-surface leading-snug">
              {item.title}
            </h4>
            <p className="text-xs sm:text-sm text-on-surface-variant font-light whitespace-pre-wrap leading-relaxed">
              {item.content}
            </p>

            {item.images && item.images.length > 0 && (
              <div className="pt-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant mb-1.5">
                  <ImageIcon size={13} className="text-primary" />
                  <span>첨부된 사진 ({item.images.length}장)</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {item.images.map((imgUrl, imgIdx) => (
                    <div
                      key={`${imgUrl}-${imgIdx}`}
                      onClick={() => onViewImage(imgUrl)}
                      className="relative aspect-video rounded-md overflow-hidden border border-outline-variant bg-surface-container-low cursor-pointer group shadow-2xs hover:border-primary transition-all"
                    >
                      <img
                        src={imgUrl}
                        alt={`첨부 사진 ${imgIdx + 1}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                        <Maximize2 size={15} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex items-center justify-end pt-2 border-t border-outline-variant/60">
        <button
          type="button"
          onClick={() => onToggleExpand(diary._id)}
          className="flex items-center gap-1 text-[11px] text-on-surface-variant hover:text-on-surface font-medium cursor-pointer"
        >
          <span>접기</span>
          <ChevronUp size={13} />
        </button>
      </div>
    </div>
  );
}
