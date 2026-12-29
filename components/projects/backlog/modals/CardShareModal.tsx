"use client";

import React, { useEffect } from "react";
import { Mail, X } from "lucide-react";
import type { BacklogItem } from "@/lib/roadmapTypes";

interface CardShareModalProps {
  targetCard: BacklogItem | null;
  emailInput: string;
  setEmailInput: (value: string) => void;
  isBusy: boolean;
  onClose: () => void;
  onAddEmail: (card: BacklogItem, email: string) => void;
  onRemoveEmail: (card: BacklogItem, email: string) => void;
}

export function CardShareModal({
  targetCard,
  emailInput,
  setEmailInput,
  isBusy,
  onClose,
  onAddEmail,
  onRemoveEmail,
}: CardShareModalProps) {
  useEffect(() => {
    if (!targetCard) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [targetCard, onClose]);

  if (!targetCard) return null;

  const sharedEmails = targetCard.sharedWithEmails || [];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-outline-variant bg-surface-container-lowest p-5 shadow-md space-y-4 text-on-surface"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-outline-variant">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-on-surface">항목 공유</h3>
            <p className="text-xs text-on-surface-variant truncate mt-0.5">{targetCard.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onAddEmail(targetCard, emailInput);
          }}
          className="space-y-2"
        >
          <p className="text-xs text-on-surface-variant">
            이메일을 추가하면 상대방 백로그에 이 항목이 표시됩니다.
          </p>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Mail
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
              />
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="name@example.com"
                className="w-full pl-8 pr-3 py-2 rounded-md bg-surface-container-low border border-outline-variant text-xs text-on-surface focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
              />
            </div>
            <button
              type="submit"
              disabled={isBusy || !emailInput.trim()}
              className="ui-button px-3.5 py-2 rounded-md bg-primary text-on-primary hover:opacity-90 disabled:opacity-50 cursor-pointer shrink-0"
            >
              {isBusy ? "처리 중" : "추가"}
            </button>
          </div>
        </form>

        <div className="space-y-2 pt-3 border-t border-outline-variant">
          <div className="flex items-center justify-between text-xs text-on-surface-variant">
            <span>공유된 사용자</span>
            <span className="tabular-nums">{sharedEmails.length}명</span>
          </div>
          {sharedEmails.length === 0 ? (
            <p className="text-xs text-on-surface-variant py-2">공유된 이메일이 없습니다.</p>
          ) : (
            <ul className="divide-y divide-outline-variant border border-outline-variant rounded-md max-h-40 overflow-y-auto">
              {sharedEmails.map((em) => (
                <li
                  key={em}
                  className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="text-on-surface truncate">{em}</span>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onRemoveEmail(targetCard, em)}
                    className="text-xs text-error hover:underline cursor-pointer shrink-0"
                  >
                    해제
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
