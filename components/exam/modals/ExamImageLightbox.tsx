"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

interface ExamImageLightboxProps {
  imageUrl: string | null;
  onClose: () => void;
}

/**
 * 문제 첨부 이미지 확대 라이트박스 모달
 */
export function ExamImageLightbox({ imageUrl, onClose }: ExamImageLightboxProps) {
  useEffect(() => {
    if (!imageUrl) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [imageUrl, onClose]);

  if (!imageUrl) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-xs p-4 animate-fade-in cursor-zoom-out"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-w-5xl w-full rounded-2xl overflow-hidden border border-white/15 bg-black shadow-lg"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 z-10 p-2 rounded-full bg-black/60 hover:bg-black/80 text-white cursor-pointer"
          aria-label="닫기"
        >
          <X size={18} />
        </button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt="문제 첨부 이미지 확대"
          className="w-full max-h-[85vh] object-contain"
        />
      </div>
    </div>
  );
}
