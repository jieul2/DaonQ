"use client";

import React from "react";
import { Mail, Share2, X } from "lucide-react";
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
  if (!targetCard) return null;

  const sharedEmails = targetCard.sharedWithEmails || [];

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 w-full max-w-md space-y-4 text-on-surface">
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-outline-variant">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Share2 size={15} className="text-primary shrink-0" />
              <h3 className="ui-card-title text-on-surface truncate">백로그 카드 즉시 공유</h3>
            </div>
            <p className="ui-caption truncate mt-0.5">카드: {targetCard.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-on-surface-variant hover:text-on-surface cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onAddEmail(targetCard, emailInput);
          }}
          className="space-y-2.5"
        >
          <p className="ui-caption">
            수락/거절 절차 없이 이메일을 추가하면 상대방의 백로그 보드에 이 카드가 즉시 표시됩니다.
          </p>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Mail
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
              />
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="user@example.com"
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-surface-container-low border border-outline-variant text-xs text-on-surface focus:outline-none focus:border-primary"
              />
            </div>
            <button
              type="submit"
              disabled={isBusy || !emailInput.trim()}
              className="px-3.5 py-2 rounded-lg bg-primary text-on-primary text-xs font-bold hover:opacity-90 disabled:opacity-50 cursor-pointer shrink-0"
            >
              {isBusy ? "처리 중" : "추가"}
            </button>
          </div>
        </form>

        <div className="space-y-2 pt-2 border-t border-outline-variant">
          <span className="text-xs font-bold text-on-surface">
            공유된 이메일 ({sharedEmails.length})
          </span>
          {sharedEmails.length === 0 ? (
            <p className="ui-caption py-1">아직 이 카드를 공유한 이메일이 없습니다.</p>
          ) : (
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {sharedEmails.map((em) => (
                <div
                  key={em}
                  className="px-3 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant flex items-center justify-between gap-2 text-xs"
                >
                  <span className="font-mono text-on-surface truncate">{em}</span>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onRemoveEmail(targetCard, em)}
                    className="text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer shrink-0"
                  >
                    해제
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
