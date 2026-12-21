/* eslint-disable @next/next/no-img-element */
"use client";

import React from "react";
import { X } from "lucide-react";

interface ImageLightboxModalProps {
  imageUrl: string;
  onClose: () => void;
}

export function ImageLightboxModal({ imageUrl, onClose }: ImageLightboxModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="relative max-w-4xl max-h-[90vh] overflow-hidden rounded-lg flex flex-col items-center"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 bg-black/70 hover:bg-black text-white p-2 rounded-full transition-colors cursor-pointer z-10 shadow-md"
          title="닫기"
        >
          <X size={18} />
        </button>
        <img
          src={imageUrl}
          alt="확대 이미지"
          className="max-w-full max-h-[85vh] object-contain rounded-lg"
        />
      </div>
    </div>
  );
}
