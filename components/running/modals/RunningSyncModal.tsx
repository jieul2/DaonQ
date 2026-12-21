"use client";

import React from "react";
import { X } from "lucide-react";

interface RunningSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SYNC_ITEMS = [
  {
    title: "Strava API 실시간 동기화",
    desc: "OAuth 연동 후 달리기 완료 시 자동 등록",
    badge: "준비중",
    badgeClass: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  },
  {
    title: "Nike Run Club 스크린샷 인식",
    desc: "인증 사진을 올리면 거리/페이스 자동 추출",
    badge: "베타 예정",
    badgeClass: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  },
  {
    title: "Apple 건강 & Apple Watch 연동",
    desc: "심박수, 케이던스, 고도 변화 자동 분석",
    badge: "개발중",
    badgeClass: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
  },
];

export function RunningSyncModal({ isOpen, onClose }: RunningSyncModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl w-full max-w-md p-5">
        <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
          <div>
            <h3 className="ui-section-title text-on-surface">자동 기록 연동 안내</h3>
            <p className="ui-caption text-on-surface-variant">러닝 앱 데이터를 자동으로 가져옵니다.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4 my-4 text-xs text-on-surface">
          <p className="leading-relaxed">
            현재 Nike Run Club, Strava, Apple Fitness, Garmin 러닝 기록을 자동으로 가져오는 API 및 OCR 인증 스캔 엔진을 개발 중입니다.
          </p>

          <div className="space-y-2">
            {SYNC_ITEMS.map((item) => (
              <div
                key={item.title}
                className="p-3 rounded-lg bg-surface-container-low border border-outline-variant flex items-center justify-between gap-2"
              >
                <div>
                  <div className="font-semibold">{item.title}</div>
                  <div className="text-[11px] text-on-surface-variant">{item.desc}</div>
                </div>
                <span className={`ui-badge px-2 py-0.5 rounded font-semibold shrink-0 ${item.badgeClass}`}>
                  {item.badge}
                </span>
              </div>
            ))}
          </div>

          <div className="p-3 rounded-lg bg-surface-container-low border border-outline-variant text-xs text-on-surface-variant leading-relaxed">
            현재는 상단의 <strong className="text-on-surface">[러닝 기록 추가]</strong> 버튼을 통해 거리와 시간, 인증 사진을 직접 등록하면 코치 피드백이 함께 기록됩니다.
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-outline-variant">
          <button
            type="button"
            onClick={onClose}
            className="ui-button px-4 py-2 rounded-lg bg-primary text-on-primary text-xs cursor-pointer hover:opacity-90 transition-opacity"
          >
            확인
          </button>
        </div>
      </div>
    </div>
  );
}
