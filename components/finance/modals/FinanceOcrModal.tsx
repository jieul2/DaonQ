"use client";

import { Camera, X } from "lucide-react";

export type OcrReceiptType = "cafe" | "mart" | "fuel" | "restaurant";

interface FinanceOcrModalProps {
  isOpen: boolean;
  isProcessing: boolean;
  onClose: () => void;
  onRunOcr: (type: OcrReceiptType) => void;
}

const OCR_SAMPLES: Array<{ type: OcrReceiptType; title: string; detail: string }> = [
  {
    type: "cafe",
    title: "스타벅스 강남점 (커피 & 디저트)",
    detail: "아이스 아메리카노 + 케이크 (₩12,300)",
  },
  {
    type: "mart",
    title: "이마트 역삼점 (장보기 생필품)",
    detail: "우유, 시리얼, 야채, 세제 (₩45,800)",
  },
  {
    type: "restaurant",
    title: "맛있는 삼겹살 (저녁 외식)",
    detail: "삼겹살 2인분 + 된장찌개 (₩38,000)",
  },
  {
    type: "fuel",
    title: "GS칼텍스 셀프주유소 (교통비)",
    detail: "휘발유 42L (₩70,000)",
  },
];

export function FinanceOcrModal({
  isOpen,
  isProcessing,
  onClose,
  onRunOcr,
}: FinanceOcrModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="max-w-md w-full bg-surface-container-lowest border border-outline-variant rounded-xl p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
          <div>
            <h3 className="ui-section-title text-on-surface flex items-center gap-1.5">
              <Camera size={16} className="text-primary" />
              <span>영수증 OCR 분석</span>
            </h3>
            <p className="ui-caption text-on-surface-variant">
              영수증에서 일시, 가맹점, 품목, 금액을 추출합니다.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-on-surface">
            테스트할 영수증 샘플을 선택하세요:
          </p>

          {OCR_SAMPLES.map((sample) => (
            <button
              key={sample.type}
              type="button"
              disabled={isProcessing}
              onClick={() => onRunOcr(sample.type)}
              className="w-full p-3 rounded-lg bg-surface-container-low border border-outline-variant hover:border-primary/50 text-left flex items-center justify-between group transition-colors cursor-pointer disabled:opacity-60"
            >
              <div>
                <div className="font-semibold text-xs text-on-surface group-hover:text-primary transition-colors">
                  {sample.title}
                </div>
                <div className="text-[11px] text-on-surface-variant">{sample.detail}</div>
              </div>
              <span className="text-xs font-semibold text-primary shrink-0">스캔하기 →</span>
            </button>
          ))}
        </div>

        {isProcessing && (
          <div className="p-3 rounded-lg bg-surface-container-low border border-outline-variant text-center text-xs font-semibold text-primary animate-pulse">
            영수증 이미지 분석 및 항목 파싱 중...
          </div>
        )}
      </div>
    </div>
  );
}
