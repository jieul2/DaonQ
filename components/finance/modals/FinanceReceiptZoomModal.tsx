"use client";

import Image from "next/image";
import { Receipt, X } from "lucide-react";

interface FinanceReceiptZoomModalProps {
  receiptUrl: string | null;
  onClose: () => void;
}

export function FinanceReceiptZoomModal({
  receiptUrl,
  onClose,
}: FinanceReceiptZoomModalProps) {
  if (!receiptUrl) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="relative max-w-lg w-full bg-surface-container-lowest rounded-xl overflow-hidden border border-outline-variant p-4 space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-2 border-b border-outline-variant">
          <span className="ui-card-title text-sm font-semibold flex items-center gap-1.5 text-on-surface">
            <Receipt size={16} className="text-primary" /> 첨부된 영수증 원본 사진
          </span>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>
        <div className="relative w-full h-80 sm:h-96 rounded-lg overflow-hidden bg-surface-container flex items-center justify-center">
          <Image
            src={receiptUrl}
            alt="영수증"
            fill
            sizes="(max-width: 640px) 100vw, 500px"
            className="object-contain"
          />
        </div>
        <div className="text-center text-xs text-on-surface-variant">
          바깥 영역을 클릭해 닫을 수 있습니다.
        </div>
      </div>
    </div>
  );
}
