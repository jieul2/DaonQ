/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useEffect } from "react";
import { Loader2, UploadCloud, X } from "lucide-react";
import { WEATHER_OPTIONS } from "../constants";

interface DiaryFormModalProps {
  mode: "create" | "edit";
  weather: string;
  onWeatherChange: (weather: string) => void;
  title: string;
  onTitleChange: (title: string) => void;
  content: string;
  onContentChange: (content: string) => void;
  images: string[];
  onRemoveImage: (index: number) => void;
  onUploadImages: (e: React.ChangeEvent<HTMLInputElement>) => void;
  isUploading: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function DiaryFormModal({
  mode,
  weather,
  onWeatherChange,
  title,
  onTitleChange,
  content,
  onContentChange,
  images,
  onRemoveImage,
  onUploadImages,
  isUploading,
  isSubmitting,
  onClose,
  onSubmit,
}: DiaryFormModalProps) {
  const isEdit = mode === "edit";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[88vh] bg-surface-container-lowest border border-outline-variant rounded-xl shadow-md p-5 flex flex-col gap-4 text-on-surface overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-outline-variant pb-3">
          <h3 className="text-base font-semibold text-on-surface">
            {isEdit ? "일기 수정" : "일기 쓰기"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md hover:bg-surface-container-low text-on-surface-variant hover:text-on-surface cursor-pointer"
            aria-label="닫기"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="flex flex-col gap-3.5 text-sm">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-on-surface-variant">날씨</span>
            <div className="flex items-center gap-1">
              {WEATHER_OPTIONS.map((w) => {
                const Icon = w.icon;
                const active = weather === w.id;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => onWeatherChange(w.id)}
                    title={w.label}
                    aria-label={w.label}
                    className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
                      active
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface-variant"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="diary-title"
              className="block text-xs font-medium text-on-surface-variant mb-1"
            >
              제목
            </label>
            <input
              id="diary-title"
              type="text"
              required
              autoFocus
              placeholder="오늘의 제목"
              value={title}
              onChange={(e) => onTitleChange(e.target.value)}
              className="w-full px-3 py-2 bg-surface-container-low rounded-md border border-outline-variant text-sm text-on-surface focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
            />
          </div>

          <div>
            <label
              htmlFor="diary-content"
              className="block text-xs font-medium text-on-surface-variant mb-1"
            >
              내용
            </label>
            <textarea
              id="diary-content"
              required
              rows={7}
              placeholder="오늘 있었던 일이나 생각"
              value={content}
              onChange={(e) => onContentChange(e.target.value)}
              className="w-full px-3 py-2 bg-surface-container-low rounded-md border border-outline-variant text-sm text-on-surface leading-7 focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30 resize-y"
            />
          </div>

          <div className="space-y-2 pt-2 border-t border-outline-variant">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-on-surface-variant">
                사진 {images.length > 0 ? `(${images.length})` : ""}
              </span>
              <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface rounded-md text-xs font-medium transition-colors cursor-pointer">
                <UploadCloud size={13} className="text-on-surface-variant" />
                <span>사진 추가</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={onUploadImages}
                  disabled={isUploading}
                  className="hidden"
                />
              </label>
            </div>

            {isUploading && (
              <div className="flex items-center gap-2 text-xs text-primary">
                <Loader2 size={13} className="animate-spin" />
                <span>업로드 중...</span>
              </div>
            )}

            {images.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {images.map((imgUrl, idx) => (
                  <div
                    key={`${imgUrl}-${idx}`}
                    className="relative w-16 h-16 rounded-md overflow-hidden border border-outline-variant bg-surface-container group"
                  >
                    <img src={imgUrl} alt={`첨부 사진 ${idx + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => onRemoveImage(idx)}
                      aria-label="사진 삭제"
                      className="absolute top-1 right-1 bg-black/70 hover:bg-black text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    >
                      <X size={11} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-outline-variant">
            <button
              type="button"
              onClick={onClose}
              className="ui-button px-3.5 py-2 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isUploading}
              className="ui-button px-4 py-2 rounded-md bg-primary text-on-primary hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? "저장 중..." : isEdit ? "수정 완료" : "등록"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
