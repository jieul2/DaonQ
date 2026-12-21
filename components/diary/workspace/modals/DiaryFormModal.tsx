/* eslint-disable @next/next/no-img-element */
"use client";

import React from "react";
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-lg bg-surface-container-lowest border border-outline-variant rounded-lg shadow-sm p-5 sm:p-6 flex flex-col gap-4 text-on-surface">
        <div className="flex items-center justify-between border-b border-outline-variant pb-2.5">
          <span className="font-semibold text-base text-on-surface">
            {isEdit ? "오늘의 일기 수정" : "오늘의 일기 쓰기"}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md hover:bg-surface-container text-on-surface-variant cursor-pointer transition-colors"
            aria-label="모달 닫기"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="flex flex-col gap-3.5 text-xs sm:text-sm">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-on-surface-variant text-xs">
              {isEdit ? "날씨:" : "오늘의 날씨:"}
            </span>
            <div className="flex items-center gap-1.5">
              {WEATHER_OPTIONS.map((w) => {
                const Icon = w.icon;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => onWeatherChange(w.id)}
                    className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
                      weather === w.id
                        ? "border-primary bg-primary/10 text-primary font-semibold shadow-xs"
                        : "border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface"
                    }`}
                    title={w.label}
                  >
                    <Icon className="w-4 h-4" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-semibold text-on-surface text-xs">
              일기 제목 {!isEdit && <span className="text-destructive">*</span>}
            </label>
            <input
              type="text"
              required
              placeholder={isEdit ? undefined : "예: 오늘 하루의 소중한 순간과 생각"}
              value={title}
              onChange={(e) => onTitleChange(e.target.value)}
              className="bg-surface-container-low p-2 rounded-md border border-outline-variant text-on-surface focus:outline-none focus:border-primary font-medium text-xs sm:text-sm"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-semibold text-on-surface text-xs">
              {isEdit ? "일기 내용" : "오늘의 일기 내용"}{" "}
              {!isEdit && <span className="text-destructive">*</span>}
            </label>
            <textarea
              required
              rows={4}
              placeholder={
                isEdit
                  ? undefined
                  : "오늘 하루 있었던 일, 생각과 느낌, 기록하고 싶은 순간을 자유롭게 적어보세요..."
              }
              value={content}
              onChange={(e) => onContentChange(e.target.value)}
              className="bg-surface-container-low p-2 rounded-md border border-outline-variant text-on-surface focus:outline-none focus:border-primary resize-none font-normal leading-relaxed text-xs sm:text-sm"
            />
          </div>

          <div className="space-y-2 pt-1 border-t border-outline-variant/60">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-on-surface text-xs">
                {isEdit ? `첨부 사진 (${images.length})` : "사진 첨부"}
              </span>
              <label className="flex items-center gap-1.5 px-2.5 py-1.5 bg-surface-container-low hover:bg-surface-container text-on-surface border border-outline-variant rounded-md text-xs font-medium transition-colors cursor-pointer">
                <UploadCloud size={13} className="text-primary" />
                <span>사진 추가 (Cloudinary)</span>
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
              <div className="flex items-center gap-2 p-2 rounded-md bg-primary/10 text-primary text-xs font-medium animate-pulse">
                <Loader2 size={13} className="animate-spin" />
                <span>
                  {isEdit
                    ? "새 사진을 업로드하고 있습니다..."
                    : "Cloudinary로 사진을 안전하게 업로드하는 중입니다..."}
                </span>
              </div>
            )}

            {images.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {images.map((imgUrl, idx) => (
                  <div
                    key={`${imgUrl}-${idx}`}
                    className="relative w-14 h-14 rounded-md overflow-hidden border border-outline-variant bg-surface-container group shadow-2xs"
                  >
                    <img
                      src={imgUrl}
                      alt={isEdit ? "첨부 이미지" : "업로드 이미지"}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => onRemoveImage(idx)}
                      className="absolute top-1 right-1 bg-black/70 hover:bg-black text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      title="사진 삭제"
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
              className="px-3 py-1.5 rounded-md text-on-surface-variant hover:bg-surface-container font-medium text-xs cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isUploading}
              className="px-4 py-1.5 rounded-md bg-primary text-on-primary font-bold text-xs hover:opacity-90 disabled:opacity-50 shadow-xs cursor-pointer"
            >
              {isEdit
                ? isSubmitting
                  ? "수정 중..."
                  : "수정 완료"
                : isSubmitting
                ? "저장 중..."
                : "등록하기"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
